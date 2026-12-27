export const MOTION_VIEWPORT = {
  once: true,
  amount: 0.12 as const,
};

export const MOTION_IDS = {
  OWNER_SIDEBAR_ACTIVE: 'owner-sidebar-active-pill',
  ADMIN_SIDEBAR_ACTIVE: 'admin-sidebar-active-pill',
  TRAINER_SIDEBAR_ACTIVE: 'trainer-sidebar-active-pill',
  MEMBER_SIDEBAR_ACTIVE: 'member-sidebar-active-pill',
} as const;

export * from './motionTokens';
export * from './transitions';
export * from './variants';
