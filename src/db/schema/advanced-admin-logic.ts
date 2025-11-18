// Advanced Admin Logic Schema
// Enhanced admin workflow with escalation, quality assurance, and advanced monitoring
// Following industry best practices for enterprise-grade admin systems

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

// Quality Assurance and Review System
export const adminQualityAssurance = pgTable(
  'admin_quality_assurance',
  {
    id: serial('id').primaryKey(),
    entityType: varchar('entity_type', { length: 50 }).notNull(), // 'print_order', 'pack_creation', etc.
    entityId: integer('entity_id').notNull(),
    adminUserId: varchar('admin_user_id', { length: 255 })
      .notNull()
      .references(() => users.userId),

    // Quality Review Dimensions
    accuracyScore: integer('accuracy_score').notNull(), // 1-10
    completenessScore: integer('completeness_score').notNull(), // 1-10
    timelinessScore: integer('timeliness_score').notNull(), // 1-10
    communicationScore: integer('communication_score').notNull(), // 1-10
    overallScore: integer('overall_score').notNull(), // Calculated average

    // Quality Issues
    criticalIssues: jsonb('critical_issues'), // Major problems that need fixing
    minorIssues: jsonb('minor_issues'), // Small issues or suggestions
    positiveAspects: jsonb('positive_aspects'), // What was done well

    // Actions Required
    requiresRetraining: boolean('requires_retraining').default(false),
    assignedRetraining: boolean('assigned_retraining').default(false),
    retrainingCompleted: boolean('retraining_completed').default(false),

    // Review Metadata
    reviewType: varchar('review_type', { length: 20 }).default('standard'), // standard, escalated, random
    reviewMethod: varchar('review_method', { length: 20 }).default('manual'), // manual, automated, hybrid
    automatedFlags: jsonb('automated_flags'), // Results from automated checks

    // Timestamps
    reviewedAt: timestamp('reviewed_at').notNull().defaultNow(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  table => ({
    // Indexes for QA analytics and lookups
    idxAdminUser: index('qa_admin_user_idx').on(
      table.adminUserId,
      table.reviewedAt.desc(),
    ),
    idxReviewType: index('qa_review_type_idx').on(
      table.reviewType,
      table.entityType,
    ),
    idxRetraining: index('qa_retraining_idx').on(
      table.requiresRetraining,
      table.assignedRetraining,
      table.retrainingCompleted,
    ),
    idxQuality: index('qa_quality_idx').on(
      table.overallScore,
      table.reviewedAt,
    ),
  }),
);

// Escalation Management System
export const adminEscalationManagement = pgTable(
  'admin_escalation_management',
  {
    id: serial('id').primaryKey(),
    originalEntityType: varchar('original_entity_type', {
      length: 50,
    }).notNull(),
    originalEntityId: integer('original_entity_id').notNull(),

    // Escalation Details
    escalationLevel: varchar('escalation_level', { length: 20 })
      .notNull()
      .default('level_1'), // level_1, level_2, level_3, critical
    escalationReason: text('escalation_reason').notNull(),
    escalationCriteria: jsonb('escalation_criteria'), // Automated criteria that triggered escalation

    // Hierarchy
    escalatedFromAdminId: varchar('escalated_from_admin_id', {
      length: 255,
    }).references(() => users.userId),
    escalatedToAdminId: varchar('escalated_to_admin_id', { length: 255 })
      .notNull()
      .references(() => users.userId),

    // Resolution
    resolutionStatus: varchar('resolution_status', { length: 20 }).default(
      'escalated',
    ), // escalated, resolved, cancelled
    resolutionDetails: text('resolution_details'),
    resolutionByAdminId: varchar('resolution_by_admin_id', {
      length: 255,
    }).references(() => users.userId),

    // SLA Tracking
    requiredResponseBy: timestamp('required_response_by'),
    actualResponseAt: timestamp('actual_response_at'),
    slaBreached: boolean('sla_breached').default(false),
    slaBreachReason: text('sla_breach_reason'),

    // Audit Trail
    escalationChain: jsonb('escalation_chain'), // History of all escalations in this chain
    resolutionActions: jsonb('resolution_actions'), // Actions taken to resolve

    // Timestamps
    escalatedAt: timestamp('escalated_at').notNull().defaultNow(),
    resolvedAt: timestamp('resolved_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  table => ({
    // Escalation management indexes
    idxFromTo: index('escalation_from_to_idx').on(
      table.escalatedFromAdminId,
      table.escalatedToAdminId,
    ),
    idxStatus: index('escalation_status_idx').on(
      table.resolutionStatus,
      table.escalatedAt,
    ),
    idxSla: index('escalation_sla_idx')
      .on(table.requiredResponseBy)
      .where(sql`${table.resolutionStatus} = 'escalated'`),
    idxEntity: index('escalation_entity_idx').on(
      table.originalEntityType,
      table.originalEntityId,
    ),
  }),
);

// Admin Notification System
export const adminNotifications = pgTable(
  'admin_notifications',
  {
    id: serial('id').primaryKey(),
    recipientAdminId: varchar('recipient_admin_id', { length: 255 })
      .notNull()
      .references(() => users.userId),

    // Notification Content
    title: varchar('title', { length: 200 }).notNull(),
    message: text('message').notNull(),
    notificationType: varchar('notification_type', { length: 50 }).notNull(), // alert, warning, info, success
    priority: varchar('priority', { length: 20 }).default('normal'), // low, normal, high, urgent
    category: varchar('category', { length: 50 }).default('general'), // workflow, quality, security, system

    // Associated Entities
    entityType: varchar('entity_type', { length: 50 }), // What the notification is about
    entityId: integer('entity_id'), // ID of the entity
    relatedUsers: jsonb('related_users'), // Users involved in this notification

    // Action Required
    actionRequired: boolean('action_required').default(false),
    actionType: varchar('action_type', { length: 50 }), // review_order, resolve_escalation, retrain_staff
    actionUrl: text('action_url'), // Direct link to take action
    actionDeadline: timestamp('action_deadline'),

    // Status and Resolution
    isRead: boolean('is_read').default(false),
    readAt: timestamp('read_at'),
    actionTaken: boolean('action_taken').default(false),
    actionTakenAt: timestamp('action_taken_at'),
    actionResolution: text('action_resolution'), // Details of what was done

    // Customization
    contextData: jsonb('context_data'), // Additional context for the notification
    notificationSettings: jsonb('notification_settings'), // User preferences for this type

    // Timestamps
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  table => ({
    // Notification management indexes
    idxRecipient: index('admin_notifications_recipient_idx').on(
      table.recipientAdminId,
      table.createdAt.desc(),
      table.isRead,
    ),
    idxType: index('admin_notifications_type_idx').on(
      table.notificationType,
      table.priority,
      table.createdAt,
    ),
    idxContext: index('admin_notifications_context_idx').on(
      table.entityType,
      table.entityId,
      table.createdAt,
    ),
    idxStatus: index('admin_notifications_status_idx').on(
      table.isRead,
      table.actionRequired,
      table.actionTaken,
      table.createdAt,
    ),
    idxExpiry: index('admin_notifications_expiry_idx')
      .on(table.expiresAt)
      .where(sql`${table.expiresAt} IS NOT NULL`),
    idxSla: index('admin_notifications_sla_idx')
      .on(table.actionDeadline)
      .where(
        sql`${table.actionRequired} = true AND ${table.actionTaken} = false`,
      ),
  }),
);

// Performance Analytics and Monitoring
export const adminPerformanceAnalytics = pgTable(
  'admin_performance_analytics',
  {
    id: serial('id').primaryKey(),
    adminUserId: varchar('admin_user_id', { length: 255 })
      .notNull()
      .references(() => users.userId),

    // Time Period
    periodType: varchar('period_type', { length: 20 }).notNull(), // hourly, daily, weekly, monthly
    periodStart: timestamp('period_start').notNull(),
    periodEnd: timestamp('period_end').notNull(),

    // Performance Metrics
    tasksCompleted: integer('tasks_completed').default(0),
    tasksAssigned: integer('tasks_assigned').default(0),
    averageProcessingTime: integer('average_processing_time'), // Minutes
    qualityScore: integer('quality_score'), // 1-100
    accuracyRate: integer('accuracy_rate'), // 1-100
    customerSatisfaction: integer('customer_satisfaction'), // 1-100

    // Efficiency Metrics
    firstTimeResolutionRate: integer('first_time_resolution_rate'), // 1-100
    escalationRate: integer('escalation_rate'), // 1-100
    slaComplianceRate: integer('sla_compliance_rate'), // 1-100

    // Time Allocation
    timeInMeetings: integer('time_in_meetings'), // Minutes
    timeInTraining: integer('time_in_training'), // Minutes
    timeInSystemUse: integer('time_in_system_use'), // Minutes
    timeInBreak: integer('time_in_break'), // Minutes

    // Workload Analysis
    workloadIntensity: varchar('workload_intensity', { length: 20 }), // low, normal, high, extreme
    burnoutRisk: varchar('burnout_risk', { length: 20 }), // low, medium, high, critical
    performanceTrend: varchar('performance_trend', { length: 20 }), // improving, stable, declining

    // Quality Metrics
    errorRate: integer('error_rate'), // 1-100
    reworkRequired: integer('rework_required'), // Number of times work was sent back
    peerReviewScore: integer('peer_review_score'), // 1-10

    // Additional Context
    notes: text('notes'),
    improvementAreas: jsonb('improvement_areas'),
    achievements: jsonb('achievements'),

    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  table => ({
    // Performance analytics indexes
    idxAdminUser: index('performance_admin_user_idx').on(
      table.adminUserId,
      table.periodStart,
      table.periodEnd,
    ),
    idxPeriodType: index('performance_period_type_idx').on(
      table.periodType,
      table.periodStart,
      table.periodEnd,
    ),
    idxQuality: index('performance_quality_idx').on(
      table.qualityScore,
      table.accuracyRate,
      table.periodStart,
    ),
    idxTrends: index('performance_trends_idx').on(
      table.performanceTrend,
      table.burnoutRisk,
      table.periodStart,
    ),
  }),
);

// Admin Work Shift and Scheduling
export const adminWorkShifts = pgTable(
  'admin_work_shifts',
  {
    id: serial('id').primaryKey(),
    adminUserId: varchar('admin_user_id', { length: 255 })
      .notNull()
      .references(() => users.userId),

    // Shift Details
    shiftType: varchar('shift_type', { length: 20 }).default('regular'), // regular, overtime, on_call
    shiftStart: timestamp('shift_start').notNull(),
    shiftEnd: timestamp('shift_end').notNull(),
    timezone: varchar('timezone', { length: 50 }).default('UTC'),

    // Shift Properties
    isActiveShift: boolean('is_active_shift').default(false),
    breakDuration: integer('break_duration').default(0), // Minutes
    maxConcurrentTasks: integer('max_concurrent_tasks').default(5),

    // Workload during shift
    tasksAssigned: integer('tasks_assigned').default(0),
    tasksCompleted: integer('tasks_completed').default(0),
    tasksEscalated: integer('tasks_escalated').default(0),

    // Availability
    availableForEscalations: boolean('available_for_escalations').default(true),
    availableForUrgentTasks: boolean('available_for_urgent_tasks').default(
      true,
    ),

    // Notes and context
    notes: text('notes'),
    coverageNotes: text('coverage_notes'),

    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  table => ({
    // Shift management indexes
    idxAdminUser: index('shifts_admin_user_idx').on(
      table.adminUserId,
      table.shiftStart,
      table.shiftEnd,
    ),
    idxActive: index('shifts_active_idx').on(
      table.isActiveShift,
      table.availableForEscalations,
      table.adminUserId,
    ),
    idxSchedule: index('shifts_schedule_idx').on(
      table.shiftStart,
      table.shiftEnd,
      table.adminUserId,
    ),
  }),
);

// Business Intelligence and Reporting
export const adminBusinessIntelligence = pgTable(
  'admin_business_intelligence',
  {
    id: serial('id').primaryKey(),

    // Report Metadata
    reportType: varchar('report_type', { length: 50 }).notNull(), // daily_summary, weekly_report, monthly_analysis
    reportCategory: varchar('report_category', { length: 50 }).notNull(), // productivity, quality, efficiency, trends
    reportPeriod: varchar('report_period', { length: 20 }).notNull(), // daily, weekly, monthly, quarterly

    // Time Range
    periodStart: timestamp('period_start').notNull(),
    periodEnd: timestamp('period_end').notNull(),

    // Key Metrics
    totalTasks: integer('total_tasks'),
    completedTasks: integer('completed_tasks'),
    escalatedTasks: integer('escalated_tasks'),
    averageCompletionTime: integer('average_completion_time'), // Minutes

    // Quality Metrics
    averageQualityScore: integer('average_quality_score'), // 1-10
    errorRate: integer('error_rate'), // 1-100
    customerSatisfaction: integer('customer_satisfaction'), // 1-100

    // Capacity Metrics
    totalAdminHours: integer('total_admin_hours'),
    activeAdminCount: integer('active_admin_count'),
    tasksPerAdminHour: integer('tasks_per_admin_hour'),

    // Trends and Insights
    productivityTrend: varchar('productivity_trend', { length: 20 }), // up, stable, down
    qualityTrend: varchar('quality_trend', { length: 20 }), // improving, stable, declining
    workloadTrend: varchar('workload_trend', { length: 20 }), // increasing, stable, decreasing

    // Detailed Analytics
    adminPerformanceData: jsonb('admin_performance_data'),
    taskDistributionData: jsonb('task_distribution_data'),
    qualityMetricsData: jsonb('quality_metrics_data'),

    // Generated Insights
    keyInsights: jsonb('key_insights'),
    recommendations: jsonb('recommendations'),
    alerts: jsonb('alerts'), // Critical issues requiring attention

    // Report Generation
    generatedBy: varchar('generated_by', { length: 50 }).default('automated'), // system, user_id
    generationTime: integer('generation_time'), // Seconds to generate report

    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  table => ({
    // BI reporting indexes
    idxReportType: index('bi_report_type_idx').on(
      table.reportType,
      table.reportPeriod,
      table.periodStart,
    ),
    idxCategory: index('bi_category_idx').on(
      table.reportCategory,
      table.reportType,
      table.periodStart,
    ),
    idxTimeRange: index('bi_time_range_idx').on(
      table.periodStart,
      table.periodEnd,
      table.reportType,
    ),
  }),
);
