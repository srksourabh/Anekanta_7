export type GlobalRole = "user" | "pending_sutradhar" | "sutradhar" | "admin";
export type TopicRole = "sutradhar" | "drashta";
export type TopicStatus = "proposed" | "approved" | "active" | "mature" | "archived";
export type ApplicationStatus = "pending" | "approved" | "rejected" | "revision_requested";
export type StatementStatus = "visible" | "hidden" | "deleted";
export type ContentFormat = "rich_text" | "markdown" | "pdf" | "docx" | "structured";
export type Language = "en" | "bn";
export type TranslationCostWillingness = "yes" | "no" | "maybe";

export function canContribute(topicStatus: TopicStatus): boolean {
  return topicStatus === "active";
}

export function canEditStatement(topicStatus: TopicStatus): boolean {
  return topicStatus === "active";
}

export function isAdmin(role: GlobalRole): boolean {
  return role === "admin";
}

export function isSutradhar(role: GlobalRole): boolean {
  return role === "sutradhar" || role === "admin";
}

export function canAccessAdminPanel(role: GlobalRole): boolean {
  return role === "admin";
}
