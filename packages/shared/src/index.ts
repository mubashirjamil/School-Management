export const platformRoles = ["UNIVERSAL_ADMIN", "SCHOOL_ADMIN", "PRINCIPAL", "HEAD_TEACHER", "TEACHER", "ACCOUNTANT", "RECEPTIONIST", "PARENT", "STUDENT"] as const;
export type PlatformRole = (typeof platformRoles)[number];

export type ApiHealth = { status: "ok"; timestamp: string; service: "school-api" };

/** Shape returned by every paginated list endpoint. */
export type Paginated<T> = { items: T[]; total: number; page: number; pageSize: number };
