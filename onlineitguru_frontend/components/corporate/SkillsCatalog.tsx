"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Bot } from "lucide-react";

interface Tool {
  name: string;
  slug?: string;
}

interface Category {
  id: string;
  label: string;
  description: string;
  skills: string[];
  tools: Tool[];
}

const categories: Category[] = [
  {
    id: "genai",
    label: "GenAI & Agentic AI",
    description:
      "Equip your teams with practical GenAI skills, effective prompting techniques, and real-world strategies that create measurable business value.",
    skills: [
      "Agentic AI",
      "Microsoft Copilot",
      "GenAI for Leadership",
      "Google AI Studio",
      "GenAI for Software Engineers",
      "ChatGPT & Prompt Engineering",
      "GenAI for Non-Technical Teams",

    ],
    tools: [
      { name: "Claude", slug: "anthropic" },
      { name: "ChatGPT", slug: "openai" },
      { name: "Make", slug: "make" },
      { name: "Miro", slug: "miro" },
    ],
  },
  {
    id: "literacy",
    label: "AI & Digital Literacy",
    description:
      "Equip your workforce with fundamental digital skills and AI awareness required for the modern digital workplace.",
    skills: [
      "Digital Workspaces",
      "AI Prompting Basics",
      "Collaborative Tools",
      "Cyber Security Awareness",
      "Remote Work Productivity",
      "Digital Communication",
      "Information Literacy",
    ],
    tools: [
      { name: "Microsoft Teams", slug: "microsoftteams" },
      { name: "Slack", slug: "slack" },
      { name: "Zoom", slug: "zoom" },
      { name: "Google Workspace", slug: "googleworkspace" },
    ],
  },
  {
    id: "data",
    label: "AI & Data",
    description:
      "Turn data into decisions. Train teams in data analysis, visualization, engineering, and database management.",
    skills: [
      "Data Analytics",
      "SQL Databases",
      "Business Intelligence",
      "Python for Data Science",
      "Data Visualization",
      "Predictive Modeling",
      "ETL Pipelines",
    ],
    tools: [
      { name: "Tableau", slug: "tableau" },
      { name: "Python", slug: "python" },
      { name: "PostgreSQL", slug: "postgresql" },
      { name: "PowerBI", slug: "powerbi" },
    ],
  },
  {
    id: "tech",
    label: "Tech",
    description:
      "Build robust, scalable software. Master modern frontend, backend, cloud architecture, and DevOps.",
    skills: [
      "Frontend Development",
      "Backend API Engineering",
      "Cloud Engineering (AWS/Azure)",
      "DevOps & CI/CD",
      "Cybersecurity",
      "System Architecture",
      "Mobile App Development",
    ],
    tools: [
      { name: "React", slug: "react" },
      { name: "Node.js", slug: "nodedotjs" },
      { name: "AWS", slug: "amazonwebservices" },
      { name: "Docker", slug: "docker" },
    ],
  },
  {
    id: "management",
    label: "Project & IT Management",
    description:
      "Deliver projects on time and on budget. Master agile methodologies, Kanban, and service management.",
    skills: [
      "Agile & Scrum",
      "Kanban Frameworks",
      "ITIL Service Management",
      "Risk Assessment",
      "Resource Allocation",
      "Product Management",
      "Stakeholder Communication",
    ],
    tools: [
      { name: "Jira", slug: "jira" },
      { name: "Trello", slug: "trello" },
      { name: "Asana", slug: "asana" },
      { name: "Confluence", slug: "confluence" },
    ],
  },
  {
    id: "business",
    label: "Business Management",
    description:
      "Scale operations, lead cross-functional teams, and execute high-growth strategic business initiatives.",
    skills: [
      "Strategic Planning",
      "Financial Modeling",
      "Operations Scaling",
      "Product Marketing",
      "Sales Operations",
      "Business Strategy",
      "Leadership & Mentoring",
    ],
    tools: [
      { name: "Salesforce", slug: "salesforce" },
      { name: "HubSpot", slug: "hubspot" },
      { name: "Notion", slug: "notion" },
      { name: "Excel", slug: "microsoftexcel" },
    ],
  },
];

function ToolIcon({ tool }: { tool: Tool }) {
  const [imgError, setImgError] = useState(false);

  if (tool.slug === "openai" || tool.slug === "chatgpt") {
    return (
      <div className="flex items-center gap-2.5 hover:bg-slate-50/50 p-1.5 rounded-xl transition-all">
        <div className="w-6 h-6 flex items-center justify-center shrink-0 text-slate-700">
          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
            <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0813 4.779-2.7582a.7944.7944 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4952 4.4953zm-9.6607-4.1254a4.47 4.47 0 0 1-.5355-3.0137l.142.0859 4.7837 2.7582a.7944.7944 0 0 0 .7854 0l5.833-3.368v2.3324a.08.08 0 0 1-.0332.0664l-4.836 2.7938a4.4944 4.4944 0 0 1-6.1394-1.655zm-1.5037-10.4579a4.47 4.47 0 0 1 2.341-1.9729l-.0047.1658v5.5162a.7944.7944 0 0 0 .3927.6813l5.833 3.368-2.02 1.1686a.0758.0758 0 0 1-.0711 0l-4.8313-2.789a4.4944 4.4944 0 0 1-1.6396-6.138zm16.4883-2.3486a4.47 4.47 0 0 1 .5355 3.0137l-.142-.0859-4.7837-2.7582a.7944.7944 0 0 0-.7854 0l-5.833 3.368V6.5816a.08.08 0 0 1 .0332-.0664l4.836-2.7938a4.4944 4.4944 0 0 1 6.1394 1.655zm1.5037 10.4579a4.47 4.47 0 0 1-2.341 1.9729l.0047-.1658v-5.5162a.7944.7944 0 0 0-.3927-.6813l-5.833-3.368 2.02-1.1686a.0758.0758 0 0 1 .0711 0l4.8313 2.789a4.4944 4.4944 0 0 1 1.6396 6.138zM12 14.3644l-2.6585-1.535 2.6585-1.535 2.6585 1.535z" />
          </svg>
        </div>
        <span className="font-bold text-slate-800 text-sm sm:text-base tracking-tight">
          {tool.name}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 hover:bg-slate-50/50 p-1.5 rounded-xl transition-all">
      <div className="w-6 h-6 flex items-center justify-center shrink-0">
        {!imgError && tool.slug ? (
          <img
            src={`https://cdn.simpleicons.org/${tool.slug}/475569`}
            alt={tool.name}
            className="w-6 h-6 object-contain"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <Bot className="w-5 h-5 text-slate-400" />
        )}
      </div>
      <span className="font-bold text-slate-800 text-sm sm:text-base tracking-tight">
        {tool.name}
      </span>
    </div>
  );
}

export default function SkillsCatalog() {
  const [activeTab, setActiveTab] = useState<string>("genai");
  const activeCategory =
    categories.find((cat) => cat.id === activeTab) || categories[0];

  return (
    <section className="py-24 bg-slate-50 relative z-10 overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[20%] right-[-10%] w-[600px] h-[600px] bg-blue-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[20%] left-[-10%] w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
        <div className="grid md:grid-cols-2 gap-8 items-end mb-12">
          <div>
            <h2 className="text-3xl sm:text-3xl font-semibold font-inter text-slate-900 tracking-tight leading-none">
              Explore Our {" "}
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent font-bold">
                AI & Digital Skills
              </span>{" "}
              Library
            </h2>
          </div>
          <div>
            <p className="text-slate-500 text-sm sm:text-base leading-relaxed md:max-w-lg md:ml-auto">
              Unlimited hands-on learning to accelerate career growth, develop in-demand skills, and create real-world business value.
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col">
            <div className="bg-white border border-slate-100 rounded-3xl p-8 sm:p-10 shadow-[0_4px_20px_rgba(0,0,0,0.02)] flex-grow flex flex-col justify-between min-h-[480px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeCategory.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-8 flex-grow"
                >
                  <p className="text-slate-600 text-base sm:text-lg font-medium leading-relaxed">
                    {activeCategory.description}
                  </p>

                  <div>
                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-5">
                      Skills
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                      {activeCategory.skills.map((skill, idx) => (
                        <div key={idx} className="flex items-center gap-3">
                          <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/25">
                            <Check className="w-3.5 h-3.5 text-white stroke-[3.5]" />
                          </div>
                          <span className="text-slate-600 text-sm sm:text-base font-semibold">
                            {skill}
                          </span>
                        </div>
                      ))}
                      <div className="flex items-center gap-3">
                        <span className="text-slate-400 text-sm sm:text-base font-semibold pl-8">
                          ... and more
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="border-t border-slate-100 pt-8 mt-8">
                <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-5">
                  Tools
                </h4>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeCategory.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="grid grid-cols-2 sm:grid-cols-4 gap-4"
                  >
                    {activeCategory.tools.map((tool, idx) => (
                      <ToolIcon key={idx} tool={tool} />
                    ))}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-stretch">
            <div className="relative rounded-3xl overflow-hidden flex-grow group shadow-lg min-h-[480px]">
              <div className="absolute inset-0 bg-blue-900/10 mix-blend-overlay z-10 pointer-events-none" />
              <img
                src="/images/skills_catalog.png"
                alt="Skills Catalog illustration"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}