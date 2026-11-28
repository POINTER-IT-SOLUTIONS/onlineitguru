const { pool, query } = require('../db/mysql');

async function listSeoPages({ search, limit, offset }) {
  const filters = ['1=1'];
  const params = [];

  if (search) {
    filters.push('(path LIKE ? OR title LIKE ? OR description LIKE ? OR object LIKE ? OR object_id LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT id, path, object, object_id, robot_index, robot_follow, canonical_url, title,
            title_source, description, description_source, created_at, updated_at,
            change_frequency, priority, \`schema\`, focus_keyword, tags
     FROM seo_pages
     WHERE ${filters.join(' AND ')}
     ORDER BY updated_at DESC, created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function countSeoPages({ search }) {
  const filters = ['1=1'];
  const params = [];

  if (search) {
    filters.push('(path LIKE ? OR title LIKE ? OR description LIKE ? OR object LIKE ? OR object_id LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM seo_pages
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function findSeoPageById(id) {
  const rows = await query(
    `SELECT id, path, object, object_id, robot_index, robot_follow, canonical_url, title,
            title_source, description, description_source, created_at, updated_at,
            change_frequency, priority, \`schema\`, focus_keyword, tags
     FROM seo_pages
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function findSeoPageMetaTags(seoPageId) {
  return query(
    `SELECT spmt.id, spmt.seo_page_id, spmt.seo_meta_tag_id, spmt.content,
            spmt.created_at, spmt.updated_at,
            smt.name, smt.property, smt.status, smt.\`group\`, smt.input_type,
            smt.default_value, smt.input_placeholder, smt.input_label, smt.input_info, smt.visibility
     FROM seo_page_meta_tags spmt
     LEFT JOIN seo_meta_tags smt
       ON smt.id = spmt.seo_meta_tag_id
     WHERE spmt.seo_page_id = ?
     ORDER BY spmt.id ASC`,
    [seoPageId]
  );
}

async function findSeoLinkTags(pageId) {
  return query(
    `SELECT id, rel, href, status, page_id, created_at, updated_at
     FROM seo_link_tags
     WHERE page_id = ?
     ORDER BY id ASC`,
    [pageId]
  );
}

async function findSeoPageImages(pageId) {
  return query(
    `SELECT id, page_id, src, title, caption, location, created_at, updated_at
     FROM seo_page_images
     WHERE page_id = ?
     ORDER BY id ASC`,
    [pageId]
  );
}

async function saveSeoPageAssociations(connection, seoPageId, payload) {
  await connection.execute('DELETE FROM seo_page_meta_tags WHERE seo_page_id = ?', [seoPageId]);
  await connection.execute('DELETE FROM seo_link_tags WHERE page_id = ?', [seoPageId]);
  await connection.execute('DELETE FROM seo_page_images WHERE page_id = ?', [seoPageId]);

  const metaTags = Array.isArray(payload.metaTags) ? payload.metaTags : [];
  for (const item of metaTags) {
    await connection.execute(
      `INSERT INTO seo_page_meta_tags (seo_page_id, seo_meta_tag_id, content, created_at, updated_at)
       VALUES (?, ?, ?, NOW(), NOW())`,
      [seoPageId, item.seoMetaTagId ?? item.metaTagId ?? item.id, item.content ?? null]
    );
  }

  const linkTags = Array.isArray(payload.linkTags) ? payload.linkTags : [];
  for (const item of linkTags) {
    await connection.execute(
      `INSERT INTO seo_link_tags (rel, href, status, page_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, NOW(), NOW())`,
      [item.rel ?? null, item.href ?? null, item.status || 'active', seoPageId]
    );
  }

  const images = Array.isArray(payload.images) ? payload.images : [];
  for (const item of images) {
    await connection.execute(
      `INSERT INTO seo_page_images (page_id, src, title, caption, location, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
      [seoPageId, item.src ?? null, item.title ?? null, item.caption ?? null, item.location ?? null]
    );
  }
}

async function createSeoPage(payload) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      `INSERT INTO seo_pages (
         path, object, object_id, robot_index, robot_follow, canonical_url, title,
         title_source, description, description_source, created_at, updated_at,
         change_frequency, priority, \`schema\`, focus_keyword, tags
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW(), ?, ?, ?, ?, ?)`,
      [
        payload.path,
        payload.object ?? null,
        payload.objectId ?? null,
        payload.robotIndex ?? 'index',
        payload.robotFollow ?? 'follow',
        payload.canonicalUrl ?? null,
        payload.title ?? null,
        payload.titleSource ?? null,
        payload.description ?? null,
        payload.descriptionSource ?? null,
        payload.changeFrequency ?? 'monthly',
        payload.priority ?? 0.5,
        payload.schema ?? null,
        payload.focusKeyword ?? null,
        payload.tagsHtml ?? payload.tags ?? null
      ]
    );

    await saveSeoPageAssociations(connection, result.insertId, payload);
    await connection.commit();

    return findSeoPageById(result.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function updateSeoPage(id, payload) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const fields = [];
    const values = [];
    const fieldMap = {
      path: 'path',
      object: 'object',
      objectId: 'object_id',
      robotIndex: 'robot_index',
      robotFollow: 'robot_follow',
      canonicalUrl: 'canonical_url',
      title: 'title',
      titleSource: 'title_source',
      description: 'description',
      descriptionSource: 'description_source',
      changeFrequency: 'change_frequency',
      priority: 'priority',
      schema: '`schema`',
      focusKeyword: 'focus_keyword',
      tagsHtml: 'tags',
      tags: 'tags'
    };

    for (const [key, column] of Object.entries(fieldMap)) {
      if (payload[key] !== undefined) {
        fields.push(`${column} = ?`);
        values.push(payload[key]);
      }
    }

    if (fields.length) {
      values.push(id);
      await connection.execute(
        `UPDATE seo_pages
         SET ${fields.join(', ')}, updated_at = NOW()
         WHERE id = ?`,
        values
      );
    }

    if (payload.metaTags !== undefined || payload.linkTags !== undefined || payload.images !== undefined) {
      await saveSeoPageAssociations(connection, id, payload);
    }

    await connection.commit();
    return findSeoPageById(id);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function removeSeoPage(id) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.execute('DELETE FROM seo_page_meta_tags WHERE seo_page_id = ?', [id]);
    await connection.execute('DELETE FROM seo_link_tags WHERE page_id = ?', [id]);
    await connection.execute('DELETE FROM seo_page_images WHERE page_id = ?', [id]);
    const [result] = await connection.execute('DELETE FROM seo_pages WHERE id = ?', [id]);
    await connection.commit();
    return result.affectedRows > 0;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function listSeoSettings({ search, limit, offset }) {
  const filters = ['1=1'];
  const params = [];

  if (search) {
    filters.push('(`key` LIKE ? OR label LIKE ? OR value LIKE ? OR description LIKE ? OR `group` LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT id, label, \`key\`, value, description, status, \`group\`, created_at, updated_at
     FROM seo_settings
     WHERE ${filters.join(' AND ')}
     ORDER BY id ASC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function countSeoSettings({ search }) {
  const filters = ['1=1'];
  const params = [];

  if (search) {
    filters.push('(`key` LIKE ? OR label LIKE ? OR value LIKE ? OR description LIKE ? OR `group` LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(`SELECT COUNT(*) AS total FROM seo_settings WHERE ${filters.join(' AND ')}`, params);
  return Number(rows[0]?.total || 0);
}

async function findSeoSettingById(id) {
  const rows = await query(
    `SELECT id, label, \`key\`, value, description, status, \`group\`, created_at, updated_at
     FROM seo_settings
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function createSeoSetting(payload) {
  const result = await query(
    `INSERT INTO seo_settings (label, \`key\`, value, description, status, \`group\`, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      payload.label ?? null,
      payload.key,
      payload.value ?? null,
      payload.description ?? null,
      payload.status || 'active',
      payload.group ?? null
    ]
  );
  return findSeoSettingById(result.insertId);
}

async function updateSeoSetting(id, payload) {
  const fields = [];
  const values = [];
  const fieldMap = {
    label: 'label',
    key: '`key`',
    value: 'value',
    description: 'description',
    status: 'status',
    group: '`group`'
  };

  for (const [key, column] of Object.entries(fieldMap)) {
    if (payload[key] !== undefined) {
      fields.push(`${column} = ?`);
      values.push(payload[key]);
    }
  }

  if (!fields.length) {
    return findSeoSettingById(id);
  }

  values.push(id);
  await query(`UPDATE seo_settings SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, values);
  return findSeoSettingById(id);
}

async function removeSeoSetting(id) {
  const result = await query('DELETE FROM seo_settings WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

async function listSeoMetaTags({ search, limit, offset }) {
  const filters = ['1=1'];
  const params = [];

  if (search) {
    filters.push('(name LIKE ? OR property LIKE ? OR input_label LIKE ? OR input_info LIKE ? OR `group` LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT id, name, property, status, \`group\`, input_type, default_value,
            input_placeholder, input_label, input_info, visibility, created_at, updated_at
     FROM seo_meta_tags
     WHERE ${filters.join(' AND ')}
     ORDER BY id ASC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function countSeoMetaTags({ search }) {
  const filters = ['1=1'];
  const params = [];

  if (search) {
    filters.push('(name LIKE ? OR property LIKE ? OR input_label LIKE ? OR input_info LIKE ? OR `group` LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(`SELECT COUNT(*) AS total FROM seo_meta_tags WHERE ${filters.join(' AND ')}`, params);
  return Number(rows[0]?.total || 0);
}

async function findSeoMetaTagById(id) {
  const rows = await query(
    `SELECT id, name, property, status, \`group\`, input_type, default_value,
            input_placeholder, input_label, input_info, visibility, created_at, updated_at
     FROM seo_meta_tags
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function createSeoMetaTag(payload) {
  const result = await query(
    `INSERT INTO seo_meta_tags (
       name, property, status, \`group\`, input_type, default_value,
       input_placeholder, input_label, input_info, visibility, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      payload.name ?? null,
      payload.property ?? null,
      payload.status || 'active',
      payload.group ?? null,
      payload.inputType || 'text',
      payload.defaultValue ?? null,
      payload.inputPlaceholder ?? null,
      payload.inputLabel ?? null,
      payload.inputInfo ?? null,
      payload.visibility || 'page'
    ]
  );
  return findSeoMetaTagById(result.insertId);
}

async function updateSeoMetaTag(id, payload) {
  const fields = [];
  const values = [];
  const fieldMap = {
    name: 'name',
    property: 'property',
    status: 'status',
    group: '`group`',
    inputType: 'input_type',
    defaultValue: 'default_value',
    inputPlaceholder: 'input_placeholder',
    inputLabel: 'input_label',
    inputInfo: 'input_info',
    visibility: 'visibility'
  };

  for (const [key, column] of Object.entries(fieldMap)) {
    if (payload[key] !== undefined) {
      fields.push(`${column} = ?`);
      values.push(payload[key]);
    }
  }

  if (!fields.length) {
    return findSeoMetaTagById(id);
  }

  values.push(id);
  await query(`UPDATE seo_meta_tags SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, values);
  return findSeoMetaTagById(id);
}

async function removeSeoMetaTag(id) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('DELETE FROM seo_page_meta_tags WHERE seo_meta_tag_id = ?', [id]);
    const [result] = await connection.execute('DELETE FROM seo_meta_tags WHERE id = ?', [id]);
    await connection.commit();
    return result.affectedRows > 0;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  listSeoPages,
  countSeoPages,
  findSeoPageById,
  findSeoPageMetaTags,
  findSeoLinkTags,
  findSeoPageImages,
  createSeoPage,
  updateSeoPage,
  removeSeoPage,
  listSeoSettings,
  countSeoSettings,
  findSeoSettingById,
  createSeoSetting,
  updateSeoSetting,
  removeSeoSetting,
  listSeoMetaTags,
  countSeoMetaTags,
  findSeoMetaTagById,
  createSeoMetaTag,
  updateSeoMetaTag,
  removeSeoMetaTag
};
