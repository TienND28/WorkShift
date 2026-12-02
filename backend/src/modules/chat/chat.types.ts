export enum ConversationType {
  DIRECT = "DIRECT",
  GROUP = "GROUP",
  SUPPORT = "SUPPORT",
  APPLICATION = "APPLICATION",
}

export enum ConversationContextType {
  JOB_POSTING = "JOB_POSTING",
  APPLICATION = "APPLICATION",
  ORGANIZATION = "ORGANIZATION",
  SYSTEM = "SYSTEM",
}

export enum ConversationStatus {
  ACTIVE = "ACTIVE",
  ARCHIVED = "ARCHIVED",
}

export enum ConversationParticipantRole {
  WORKER = "WORKER",
  EMPLOYER = "EMPLOYER",
  ADMIN = "ADMIN",
  SUPPORT = "SUPPORT",
  MEMBER = "MEMBER",
}

export enum ChatMessageType {
  TEXT = "TEXT",
  JOB_SHARE = "JOB_SHARE",
  APPLICATION_SHARE = "APPLICATION_SHARE",
  SYSTEM = "SYSTEM",
}
