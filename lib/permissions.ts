// Codes de permissions — source de vérité unique.
// Toute autorisation est vérifiée côté serveur via lib/auth/permissions.ts.

export const PERMISSIONS = {
  CONTENT_READ: "content:read",
  CONTENT_WRITE: "content:write",
  CONTENT_SUBMIT: "content:submit",
  CONTENT_PUBLISH: "content:publish",
  CONTENT_ARCHIVE: "content:archive",
  MEDIA_WRITE: "media:write",
  PEOPLE_READ: "people:read",
  PEOPLE_WRITE: "people:write",
  INTERACTIONS_WRITE: "interactions:write",
  TASKS_READ: "tasks:read",
  TASKS_WRITE: "tasks:write",
  NOTIFICATIONS_READ: "notifications:read",
  REGISTRATIONS_READ: "registrations:read",
  REGISTRATIONS_WRITE: "registrations:write",
  AUDIT_READ: "audit:read",
  USERS_MANAGE: "users:manage",
  ROLES_MANAGE: "roles:manage",
  SETTINGS_MANAGE: "settings:manage",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLES = {
  VISITEUR: "VISITEUR",
  MEMBRE: "MEMBRE",
  ACCUEILLANT: "ACCU" + "EILLANT",
  ACCOMPAGNATEUR: "ACCOMPAGNATEUR",
  RESPONSABLE_MINISTERE: "RESPONSABLE_MINISTERE",
  ADMINISTRATEUR: "ADMINISTRATEUR",
  DIRECTION_PASTORALE: "DIRECTION_PASTORALE",
} as const;

export type RoleCode = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<RoleCode, string> = {
  VISITEUR: "Visiteur",
  MEMBRE: "Membre",
  ACCUEILLANT: "Accueillant",
  ACCOMPAGNATEUR: "Accompagnateur",
  RESPONSABLE_MINISTERE: "Responsable de ministère",
  ADMINISTRATEUR: "Administrateur",
  DIRECTION_PASTORALE: "Direction pastorale",
};
