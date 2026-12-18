const chatRepository = require('../repositories/chat.repository');
const AppError = require('../utils/app-error');

function resolveCounsellorName(adminUser) {
  const raw = String(adminUser?.name || '').trim();
  if (!raw || raw.toLowerCase() === 'admin' || raw.toLowerCase() === 'super admin') {
    return 'Advisor';
  }
  return raw;
}

async function listSessions(queryParams) {
  await chatRepository.processIdleSessions().catch(() => {});
  const [sessions, summary] = await Promise.all([
    chatRepository.listAdminSessions(queryParams),
    chatRepository.getAdminSummary(queryParams?.day)
  ]);

  return { sessions, summary };
}

async function getSummary(day = 'all') {
  await chatRepository.processIdleSessions().catch(() => {});
  return chatRepository.getAdminSummary(day);
}

async function getSessionMessages(sessionId, afterId = 0) {
  const session = await chatRepository.findById(sessionId);
  if (!session) {
    throw new AppError(404, 'Chat session not found');
  }

  await chatRepository.markReadByAdmin(sessionId);
  const messages = await chatRepository.listMessages(sessionId, afterId, 200);
  const updatedSession = await chatRepository.findById(sessionId);

  return { session: updatedSession, messages };
}

async function takeoverSession(sessionId, adminUser) {
  const existing = await chatRepository.findById(sessionId);
  if (!existing) {
    throw new AppError(404, 'Chat session not found');
  }
  if (existing.status === 'closed') {
    throw new AppError(400, 'Cannot take over a closed chat session');
  }

  const adminName = resolveCounsellorName(adminUser);
  const alreadyMine = existing.assignedAdminId === adminUser.id && existing.status === 'human_active';

  const claimed = await chatRepository.takeoverSession({
    sessionId,
    adminId: adminUser.id,
    adminName
  });

  if (!claimed) {
    throw new AppError(
      409,
      `This chat is already being handled by ${existing.assignedAdminName || 'another advisor'}.`
    );
  }

  let systemMessage = null;
  if (!alreadyMine && !(await chatRepository.hasJoinSystemMessage(sessionId))) {
    systemMessage = await chatRepository.addMessage({
      sessionId,
      senderType: 'system',
      senderId: adminUser.id,
      senderName: adminName,
      content: `${adminName} joined the chat to assist you live.`,
      incrementAdminUnread: false
    });
  }

  const session = await chatRepository.findById(sessionId);
  return { session, systemMessage };
}

async function sendAdminReply(sessionId, content, adminUser) {
  const existing = await chatRepository.findById(sessionId);
  if (!existing) {
    throw new AppError(404, 'Chat session not found');
  }
  if (existing.status === 'closed') {
    throw new AppError(400, 'Cannot reply to a closed chat session');
  }

  const adminName = resolveCounsellorName(adminUser);

  // Auto-claim if not yet taken over by anyone
  if (existing.status !== 'human_active') {
    const claimed = await chatRepository.takeoverSession({
      sessionId,
      adminId: adminUser.id,
      adminName
    });
    if (!claimed) {
      throw new AppError(
        409,
        `This chat is already being handled by ${existing.assignedAdminName || 'another advisor'}.`
      );
    }
    if (!(await chatRepository.hasJoinSystemMessage(sessionId))) {
      await chatRepository.addMessage({
        sessionId,
        senderType: 'system',
        senderId: adminUser.id,
        senderName: adminName,
        content: `${adminName} joined the chat to assist you live.`,
        incrementAdminUnread: false
      });
    }
  } else if (existing.assignedAdminId && existing.assignedAdminId !== adminUser.id) {
    throw new AppError(
      409,
      `This chat is assigned to ${existing.assignedAdminName || 'another advisor'}.`
    );
  }

  const message = await chatRepository.addMessage({
    sessionId,
    senderType: 'agent',
    senderId: adminUser.id,
    senderName: adminName,
    content,
    incrementAdminUnread: false
  });
  await chatRepository.markReadByAdmin(sessionId);

  const session = await chatRepository.findById(sessionId);
  return { session, message };
}

async function releaseSession(sessionId, adminUser) {
  const existing = await chatRepository.findById(sessionId);
  if (!existing) {
    throw new AppError(404, 'Chat session not found');
  }
  if (existing.status === 'closed') {
    throw new AppError(400, 'Chat session is already closed');
  }

  const session = await chatRepository.releaseSession({ sessionId });
  return { session, systemMessage: null };
}

async function closeSession(sessionId, adminUser) {
  const existing = await chatRepository.findById(sessionId);
  if (!existing) {
    throw new AppError(404, 'Chat session not found');
  }

  const adminName = resolveCounsellorName(adminUser);
  const session = await chatRepository.closeSession({ sessionId });
  const systemMessage = await chatRepository.addMessage({
    sessionId,
    senderType: 'system',
    senderId: adminUser.id,
    senderName: adminName,
    content: `Chat closed by ${adminName}. Feel free to start a new chat anytime!`,
    incrementAdminUnread: false
  });

  return { session, systemMessage };
}

async function requestVisitorDetails(sessionId, adminUser) {
  const existing = await chatRepository.findById(sessionId);
  if (!existing) {
    throw new AppError(404, 'Chat session not found');
  }
  if (existing.status === 'closed') {
    throw new AppError(400, 'Cannot request details in a closed chat session');
  }

  const adminName = resolveCounsellorName(adminUser);
  const session = await chatRepository.markDetailsRequested(sessionId);
  const systemMessage = await chatRepository.addMessage({
    sessionId,
    senderType: 'system',
    senderId: adminUser.id,
    senderName: adminName,
    content: `${adminName} shared a quick details form — please share your contact details below so we can assist you better.`,
    incrementAdminUnread: false
  });

  return { session, systemMessage };
}

async function lookupCourses({ q, slug }) {
  return chatRepository.lookupCoursesForChat({
    search: q ? String(q).trim() : '',
    slug: slug ? String(slug).trim() : '',
    limit: 8
  });
}

async function setPresence(adminUser, available) {
  const wanted = Boolean(available);
  const presence = await chatRepository.setAgentPresence({
    userId: adminUser.id,
    available: wanted
  });
  // Going offline: hand live chats back to AI so status matches the navbar toggle
  if (!wanted) {
    await chatRepository.releaseAgentLiveChats(adminUser.id).catch(() => 0);
  }
  return presence;
}

async function heartbeatPresence(adminUser) {
  return chatRepository.heartbeatAgentPresence(adminUser.id);
}

async function getPresence(adminUser) {
  return chatRepository.getAgentPresence(adminUser.id);
}

module.exports = {
  listSessions,
  getSummary,
  getSessionMessages,
  takeoverSession,
  sendAdminReply,
  releaseSession,
  closeSession,
  requestVisitorDetails,
  lookupCourses,
  setPresence,
  heartbeatPresence,
  getPresence
};
