// Enhanced Admin Workflow Schema for improved relationships
// This schema provides comprehensive admin workflow management
// Following industry standards for audit trails, approval workflows, and relationship integrity

import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { users } from './users';
import { printOrders } from './print-orders';
import { adminPackCreations } from './admin-packs';

// Admin action types for comprehensive audit trails
export const AdminActionType = {
  REVIEW_PRINT_ORDER: 'review_print_order',
  APPROVE_PRINT_ORDER: 'approve_print_order',
  REJECT_PRINT_ORDER: 'reject_print_order',
  UPDATE_PRINT_STATUS: 'update_print_status',
  CREATE_PACK_TEMPLATE: 'create_pack_template',
  GENERATE_PACK: 'generate_pack',
  MODIFY_USER_CREDITS: 'modify_user_credits',
  SUSPEND_USER: 'suspend_user',
  BAN_USER: 'ban_user',
  UNBAN_USER: 'unban_user',
  REVIEW_CONTENT: 'review_content',
  APPROVE_CONTENT: 'approve_content',
  REJECT_CONTENT: 'reject_content',
} as const;

// Admin permission levels
export const AdminPermissionLevel = {
  JUNIOR_ADMIN: 'junior_admin', // Basic admin functions
  SENIOR_ADMIN: 'senior_admin', // Full admin functions
  SUPER_ADMIN: 'super_admin', // System-level functions
} as const;

// Admin user roles and permissions
export const adminUserRoles = pgTable('admin_user_roles', {
  id: serial('id').primaryKey(),
  userId: varchar('user_id', { length: 255 })
    .notNull()
    .unique()
    .references(() => users.userId, { onDelete: 'cascade' }),
  permissionLevel: varchar('permission_level', { length: 20 })
    .notNull()
    .default(AdminPermissionLevel.JUNIOR_ADMIN),

  // Specialized permissions
  canApprovePrintOrders: boolean('can_approve_print_orders')
    .notNull()
    .default(false),
  canModifyCredits: boolean('can_modify_credits').notNull().default(false),
  canManageUsers: boolean('can_manage_users').notNull().default(false),
  canGeneratePacks: boolean('can_generate_packs').notNull().default(false),
  canReviewContent: boolean('can_review_content').notNull().default(true),

  // Assigned by admin
  assignedByAdminId: varchar('assigned_by_admin_id', { length: 255 })
    .notNull()
    .references(() => users.userId),
  assignedAt: timestamp('assigned_at').defaultNow().notNull(),

  // Status
  isActive: boolean('is_active').notNull().default(true),
  lastActivityAt: timestamp('last_activity_at'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Admin action audit log with enhanced relationship tracking
export const adminActionsAudit = pgTable(
  'admin_actions_audit',
  {
    id: serial('id').primaryKey(),

    // Admin performing the action
    adminUserId: varchar('admin_user_id', { length: 255 })
      .notNull()
      .references(() => users.userId, { onDelete: 'restrict' }),

    // Action details
    actionType: varchar('action_type', { length: 50 }).notNull(),
    actionDescription: text('action_description').notNull(),

    // Target entities with foreign key relationships
    targetUserId: varchar('target_user_id', { length: 255 }).references(
      () => users.userId,
    ),
    targetPrintOrderId: integer('target_print_order_id').references(
      () => printOrders.id,
    ),
    targetPackCreationId: integer('target_pack_creation_id').references(
      () => adminPackCreations.id,
    ),

    // Action metadata
    oldValues: jsonb('old_values'), // Previous state of affected entities
    newValues: jsonb('new_values'), // New state after action
    changes: jsonb('changes'), // Specific changes made

    // Business justification
    justification: text('justification'), // Why this action was taken
    riskAssessment: varchar('risk_assessment', { length: 20 }).default('low'), // low | medium | high

    // Compliance and audit
    complianceFlags: jsonb('compliance_flags'), // GDPR, SOX compliance flags
    ipAddress: varchar('ip_address', { length: 45 }), // Admin's IP for security
    userAgent: text('user_agent'), // Admin's browser/client info

    // Outcome and status
    actionStatus: varchar('action_status', { length: 20 }).default('completed'), // pending | completed | failed | rolled_back
    failureReason: text('failure_reason'), // If action failed

    // Timestamps
    executedAt: timestamp('executed_at').notNull().defaultNow(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  table => ({
    // Performance indexes for admin audit queries
    idxAdminUser: index('admin_actions_audit_admin_user_idx').on(
      table.adminUserId,
      table.executedAt,
    ),
    idxActionType: index('admin_actions_audit_action_type_idx').on(
      table.actionType,
      table.executedAt,
    ),
    idxTargetEntities: index('admin_actions_audit_target_entities_idx').on(
      table.targetUserId,
      table.targetPrintOrderId,
      table.targetPackCreationId,
    ),
    idxExecutedAt: index('admin_actions_audit_executed_at_idx').on(
      table.executedAt,
    ),
    idxStatus: index('admin_actions_audit_status_idx').on(table.actionStatus),
    idxRiskAssessment: index('admin_actions_audit_risk_idx').on(
      table.riskAssessment,
    ),

    // Composite indexes for common queries
    idxAdminDashboard: index('admin_actions_audit_dashboard_idx').on(
      table.adminUserId,
      table.actionType,
      table.executedAt.desc(),
    ),
    idxRecentActions: index('admin_actions_audit_recent_idx')
      .on(table.executedAt.desc(), table.actionType)
      .where(sql`${table.executedAt} > NOW() - INTERVAL '30 days'`),
  }),
);

// Print order admin workflow states
export const adminPrintOrderWorkflow = pgTable(
  'admin_print_order_workflow',
  {
    id: serial('id').primaryKey(),
    printOrderId: integer('print_order_id')
      .notNull()
      .unique()
      .references(() => printOrders.id, { onDelete: 'cascade' }),

    // Workflow state
    currentStep: varchar('current_step', { length: 50 })
      .notNull()
      .default('initial_review'),
    workflowStatus: varchar('workflow_status', { length: 20 })
      .notNull()
      .default('active'),

    // Assignment and ownership
    assignedAdminId: varchar('assigned_admin_id', { length: 255 }).references(
      () => users.userId,
    ),
    assignedByAdminId: varchar('assigned_by_admin_id', {
      length: 255,
    }).references(() => users.userId),
    assignedAt: timestamp('assigned_at'),

    // SLA and priority tracking
    priority: varchar('priority', { length: 20 }).default('normal'), // low | normal | high | urgent
    slaDueAt: timestamp('sla_due_at'), // Service level agreement deadline
    escalatedAt: timestamp('escalated_at'),

    // Review process tracking
    initialReviewAt: timestamp('initial_review_at'),
    initialReviewerId: varchar('initial_reviewer_id', {
      length: 255,
    }).references(() => users.userId),

    finalApprovalAt: timestamp('final_approval_at'),
    finalApproverId: varchar('final_approver_id', { length: 255 }).references(
      () => users.userId,
    ),

    // Quality control
    qualityScore: integer('quality_score'), // 1-10 quality rating
    qualityFeedback: text('quality_feedback'),
    requiresRework: boolean('requires_rework').default(false),

    // Workflow metadata
    workflowData: jsonb('workflow_data'), // Additional workflow-specific data
    stepHistory: jsonb('step_history'), // Historical record of workflow steps

    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    // Workflow management indexes
    idxPrintOrder: index('admin_workflow_print_order_idx').on(
      table.printOrderId,
    ),
    idxAssignedAdmin: index('admin_workflow_assigned_admin_idx').on(
      table.assignedAdminId,
    ),
    idxCurrentStep: index('admin_workflow_step_idx').on(table.currentStep),
    idxPriority: index('admin_workflow_priority_idx').on(
      table.priority,
      table.createdAt,
    ),
    idxSla: index('admin_workflow_sla_idx')
      .on(table.slaDueAt)
      .where(sql`${table.workflowStatus} = 'active'`),
    idxStatus: index('admin_workflow_status_idx').on(table.workflowStatus),
  }),
);

// Admin workload balancing and capacity management
export const adminCapacityManagement = pgTable(
  'admin_capacity_management',
  {
    id: serial('id').primaryKey(),
    adminUserId: varchar('admin_user_id', { length: 255 })
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),

    // Capacity metrics
    maxConcurrentOrders: integer('max_concurrent_orders').notNull().default(10),
    currentActiveOrders: integer('current_active_orders').notNull().default(0),

    // Workload tracking
    ordersCompletedToday: integer('orders_completed_today').default(0),
    ordersCompletedWeek: integer('orders_completed_week').default(0),
    averageProcessingTime: integer('average_processing_time'), // Minutes

    // Availability
    isAvailableForAssignment: boolean('is_available_for_assignment').default(
      true,
    ),
    unavailableUntil: timestamp('unavailable_until'),

    // Performance metrics
    qualityRating: integer('quality_rating'), // 1-10 average rating
    customerSatisfactionScore: integer('customer_satisfaction_score'), // 1-10

    // Preferences and specialization
    specializationAreas: jsonb('specialization_areas'), // ['print_orders', 'user_management', 'content_moderation']
    preferredShift: varchar('preferred_shift', { length: 20 }), // morning | afternoon | evening | flexible

    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    // Capacity management indexes
    idxAdminUser: index('admin_capacity_admin_idx').on(table.adminUserId),
    idxAvailability: index('admin_capacity_availability_idx').on(
      table.isAvailableForAssignment,
      table.currentActiveOrders,
    ),
    idxSpecialization: index('admin_capacity_specialization_idx').using(
      'gin',
      table.specializationAreas,
    ),
  }),
);

// Business rules and validation engine
export const adminBusinessRules = pgTable('admin_business_rules', {
  id: serial('id').primaryKey(),
  ruleName: varchar('rule_name', { length: 100 }).notNull().unique(),
  ruleDescription: text('rule_description').notNull(),

  // Rule conditions and actions
  conditions: jsonb('conditions').notNull(), // Conditions that trigger the rule
  actions: jsonb('actions').notNull(), // Actions to take when conditions are met

  // Rule metadata
  ruleCategory: varchar('rule_category', { length: 50 }).notNull(), // validation | routing | escalation | automation
  severity: varchar('severity', { length: 20 }).default('medium'), // low | medium | high | critical

  // Control flags
  isActive: boolean('is_active').default(true),
  requiresAdminApproval: boolean('requires_admin_approval').default(false),

  // Audit
  createdByAdminId: varchar('created_by_admin_id', { length: 255 })
    .notNull()
    .references(() => users.userId),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),

  // Usage tracking
  triggerCount: integer('trigger_count').default(0),
  lastTriggeredAt: timestamp('last_triggered_at'),
});

// Export types
export type AdminUserRole = typeof adminUserRoles.$inferSelect;
export type AdminActionAudit = typeof adminActionsAudit.$inferSelect;
export type AdminPrintOrderWorkflow =
  typeof adminPrintOrderWorkflow.$inferSelect;
export type AdminCapacityManagement =
  typeof adminCapacityManagement.$inferSelect;
export type AdminBusinessRule = typeof adminBusinessRules.$inferSelect;
