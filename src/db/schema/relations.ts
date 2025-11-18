import { relations } from 'drizzle-orm';
import { cards } from './cards';
import { collectionCards, collections } from './collections';
import { users } from './users';
import { claimedSpecialCards } from './special-collection';
import {
  cardComments,
  cardLikes,
  cardRatings,
  collectionComments,
  collectionFollows,
  collectionLikes,
  collectionRatings,
} from './card-social';
import { marketplaceListings } from './marketplace';
import { notifications } from './notifications';
import { follows } from './follows';
import { creditTransactions } from './credit-transactions';
import {
  sellerBalances,
  sellerTransactions,
  withdrawalRequests,
} from './seller-balances';
import { printOrders } from './print-orders';
import {
  adminActionsAudit,
  adminCapacityManagement,
  adminPrintOrderWorkflow,
  adminUserRoles,
} from './admin-workflow';
import {
  adminCreatedCards,
  adminPackCategories,
  adminPackCreations,
  adminPackTemplates,
} from './admin-packs';

// Define relationships for crds table
export const cardsRelations = relations(cards, ({ many }) => ({
  collectionCards: many(collectionCards),
  likes: many(cardLikes),
  comments: many(cardComments),
  ratings: many(cardRatings),
}));

// Define relationships for collections table
export const collectionsRelations = relations(collections, ({ many }) => ({
  collectionCards: many(collectionCards),
  likes: many(collectionLikes),
  comments: many(collectionComments),
  ratings: many(collectionRatings),
  follows: many(collectionFollows),
}));

// Define relationships for collection_cards junction table
export const collectionCardsRelations = relations(
  collectionCards,
  ({ one }) => ({
    card: one(cards, {
      fields: [collectionCards.cardId],
      references: [cards.id],
    }),
    collection: one(collections, {
      fields: [collectionCards.collectionId],
      references: [collections.id],
    }),
    user: one(users, {
      fields: [collectionCards.userId],
      references: [users.userId],
    }),
  }),
);

// Define relationships for users table
export const usersRelations = relations(users, ({ many }) => ({
  collections: many(collections),
  collectionCards: many(collectionCards),
  cardLikes: many(cardLikes),
  cardComments: many(cardComments),
  cardRatings: many(cardRatings),
  collectionLikes: many(collectionLikes),
  collectionComments: many(collectionComments),
  collectionRatings: many(collectionRatings),
  collectionFollows: many(collectionFollows),
  marketplaceListingsAsSeller: many(marketplaceListings, {
    relationName: 'sellerListings',
  }),
  marketplaceListingsAsBuyer: many(marketplaceListings, {
    relationName: 'buyerListings',
  }),
  marketplaceListingsAsModerator: many(marketplaceListings, {
    relationName: 'moderatorListings',
  }),
  sentNotifications: many(notifications, {
    relationName: 'sentNotifications',
  }),
  receivedNotifications: many(notifications, {
    relationName: 'receivedNotifications',
  }),
  followers: many(follows, {
    relationName: 'followers',
  }),
  following: many(follows, {
    relationName: 'following',
  }),
  creditTransactions: many(creditTransactions),
  sellerTransactions: many(sellerTransactions),
  withdrawalRequests: many(withdrawalRequests),
}));

// Define relationships for card likes table
export const cardLikesRelations = relations(cardLikes, ({ one }) => ({
  card: one(cards, {
    fields: [cardLikes.cardId],
    references: [cards.id],
  }),
  user: one(users, {
    fields: [cardLikes.userId],
    references: [users.userId],
  }),
}));

// Define relationships for card comments table
export const cardCommentsRelations = relations(cardComments, ({ one }) => ({
  card: one(cards, {
    fields: [cardComments.cardId],
    references: [cards.id],
  }),
  user: one(users, {
    fields: [cardComments.userId],
    references: [users.userId],
  }),
}));

// Define relationships for card ratings table
export const cardRatingsRelations = relations(cardRatings, ({ one }) => ({
  card: one(cards, {
    fields: [cardRatings.cardId],
    references: [cards.id],
  }),
  user: one(users, {
    fields: [cardRatings.userId],
    references: [users.userId],
  }),
}));

// Define relationships for marketplace listings table
export const marketplaceListingsRelations = relations(
  marketplaceListings,
  ({ one }) => ({
    seller: one(users, {
      fields: [marketplaceListings.sellerUserId],
      references: [users.userId],
      relationName: 'sellerListings',
    }),
    buyer: one(users, {
      fields: [marketplaceListings.buyerUserId],
      references: [users.userId],
      relationName: 'buyerListings',
    }),
    moderator: one(users, {
      fields: [marketplaceListings.moderatedBy],
      references: [users.userId],
      relationName: 'moderatorListings',
    }),
  }),
);

// Define relationships for notifications table
export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.userId],
    relationName: 'receivedNotifications',
  }),
  fromUser: one(users, {
    fields: [notifications.fromUserId],
    references: [users.userId],
    relationName: 'sentNotifications',
  }),
  card: one(cards, {
    fields: [notifications.cardId],
    references: [cards.id],
  }),
  listing: one(marketplaceListings, {
    fields: [notifications.listingId],
    references: [marketplaceListings.id],
  }),
}));

// Define relationships for follows table (self-referencing)
export const followsRelations = relations(follows, ({ one }) => ({
  follower: one(users, {
    fields: [follows.followerUserId],
    references: [users.userId],
    relationName: 'followers',
  }),
  following: one(users, {
    fields: [follows.followingUserId],
    references: [users.userId],
    relationName: 'following',
  }),
}));

// Define relationships for credit transactions table
export const creditTransactionsRelations = relations(
  creditTransactions,
  ({ one }) => ({
    user: one(users, {
      fields: [creditTransactions.userId],
      references: [users.userId],
    }),
  }),
);

// Define relationships for seller balances table
export const sellerBalancesRelations = relations(
  sellerBalances,
  ({ many }) => ({
    user: many(users),
    sellerTransactions: many(sellerTransactions),
  }),
);

// Define relationships for seller transactions table
export const sellerTransactionsRelations = relations(
  sellerTransactions,
  ({ one }) => ({
    user: one(users, {
      fields: [sellerTransactions.userId],
      references: [users.userId],
    }),
    listing: one(marketplaceListings, {
      fields: [sellerTransactions.listingId],
      references: [marketplaceListings.id],
    }),
    withdrawal: one(withdrawalRequests, {
      fields: [sellerTransactions.withdrawalId],
      references: [withdrawalRequests.id],
    }),
  }),
);

// Define relationships for withdrawal requests table
export const withdrawalRequestsRelations = relations(
  withdrawalRequests,
  ({ one, many }) => ({
    user: one(users, {
      fields: [withdrawalRequests.userId],
      references: [users.userId],
    }),
    sellerTransactions: many(sellerTransactions),
  }),
);

// Define relationships for collection likes table
export const collectionLikesRelations = relations(
  collectionLikes,
  ({ one }) => ({
    collection: one(collections, {
      fields: [collectionLikes.collectionId],
      references: [collections.id],
    }),
    user: one(users, {
      fields: [collectionLikes.userId],
      references: [users.userId],
    }),
  }),
);

// Define relationships for collection comments table
export const collectionCommentsRelations = relations(
  collectionComments,
  ({ one }) => ({
    collection: one(collections, {
      fields: [collectionComments.collectionId],
      references: [collections.id],
    }),
    user: one(users, {
      fields: [collectionComments.userId],
      references: [users.userId],
    }),
  }),
);

// Define relationships for collection ratings table
export const collectionRatingsRelations = relations(
  collectionRatings,
  ({ one }) => ({
    collection: one(collections, {
      fields: [collectionRatings.collectionId],
      references: [collections.id],
    }),
    user: one(users, {
      fields: [collectionRatings.userId],
      references: [users.userId],
    }),
  }),
);

// Define relationships for collection follows table
export const collectionFollowsRelations = relations(
  collectionFollows,
  ({ one }) => ({
    collection: one(collections, {
      fields: [collectionFollows.collectionId],
      references: [collections.id],
    }),
    user: one(users, {
      fields: [collectionFollows.userId],
      references: [users.userId],
    }),
  }),
);

// Define relationships for print orders table
export const printOrdersRelations = relations(printOrders, ({ one }) => ({
  user: one(users, {
    fields: [printOrders.userId],
    references: [users.userId],
  }),
  card: one(cards, {
    fields: [printOrders.cardId],
    references: [cards.id],
  }),
  specialCard: one(claimedSpecialCards, {
    fields: [printOrders.specialCardId],
    references: [claimedSpecialCards.id],
  }),
  adminCreatedCard: one(adminCreatedCards, {
    fields: [printOrders.adminCreatedCardId],
    references: [adminCreatedCards.id],
  }),
  reviewedByAdmin: one(users, {
    fields: [printOrders.reviewedByAdminId],
    references: [users.userId],
    relationName: 'printOrderReviewer',
  }),
  lastModifiedByAdmin: one(users, {
    fields: [printOrders.lastModifiedByAdminId],
    references: [users.userId],
    relationName: 'printOrderModifier',
  }),
}));

// Define relationships for admin user roles table
export const adminUserRolesRelations = relations(adminUserRoles, ({ one }) => ({
  user: one(users, {
    fields: [adminUserRoles.userId],
    references: [users.userId],
  }),
  assignedByAdmin: one(users, {
    fields: [adminUserRoles.assignedByAdminId],
    references: [users.userId],
    relationName: 'adminRoleAssigner',
  }),
}));

// Define relationships for admin actions audit table
export const adminActionsAuditRelations = relations(
  adminActionsAudit,
  ({ one }) => ({
    adminUser: one(users, {
      fields: [adminActionsAudit.adminUserId],
      references: [users.userId],
    }),
    targetUser: one(users, {
      fields: [adminActionsAudit.targetUserId],
      references: [users.userId],
      relationName: 'adminAuditTargetUser',
    }),
    targetPrintOrder: one(printOrders, {
      fields: [adminActionsAudit.targetPrintOrderId],
      references: [printOrders.id],
    }),
    targetPackCreation: one(adminPackCreations, {
      fields: [adminActionsAudit.targetPackCreationId],
      references: [adminPackCreations.id],
    }),
  }),
);

// Define relationships for admin print order workflow table
export const adminPrintOrderWorkflowRelations = relations(
  adminPrintOrderWorkflow,
  ({ one }) => ({
    printOrder: one(printOrders, {
      fields: [adminPrintOrderWorkflow.printOrderId],
      references: [printOrders.id],
    }),
    assignedAdmin: one(users, {
      fields: [adminPrintOrderWorkflow.assignedAdminId],
      references: [users.userId],
      relationName: 'assignedAdmin',
    }),
    assignedByAdmin: one(users, {
      fields: [adminPrintOrderWorkflow.assignedByAdminId],
      references: [users.userId],
      relationName: 'assignmentAssigner',
    }),
    initialReviewer: one(users, {
      fields: [adminPrintOrderWorkflow.initialReviewerId],
      references: [users.userId],
      relationName: 'initialReviewer',
    }),
    finalApprover: one(users, {
      fields: [adminPrintOrderWorkflow.finalApproverId],
      references: [users.userId],
      relationName: 'finalApprover',
    }),
  }),
);

// Define relationships for admin capacity management table
export const adminCapacityManagementRelations = relations(
  adminCapacityManagement,
  ({ one }) => ({
    adminUser: one(users, {
      fields: [adminCapacityManagement.adminUserId],
      references: [users.userId],
    }),
  }),
);

// Define relationships for admin pack templates table
export const adminPackTemplatesRelations = relations(
  adminPackTemplates,
  ({ one, many }) => ({
    packCreations: many(adminPackCreations),
    createdByAdmin: one(users, {
      fields: [adminPackTemplates.createdById],
      references: [users.userId],
    }),
  }),
);

// Define relationships for admin pack creations table
export const adminPackCreationsRelations = relations(
  adminPackCreations,
  ({ one, many }) => ({
    template: one(adminPackTemplates, {
      fields: [adminPackCreations.templateId],
      references: [adminPackTemplates.id],
    }),
    recipientUser: one(users, {
      fields: [adminPackCreations.recipientUserId],
      references: [users.userId],
      relationName: 'packRecipient',
    }),
    createdByAdmin: one(users, {
      fields: [adminPackCreations.createdById],
      references: [users.userId],
      relationName: 'packCreator',
    }),
    createdCards: many(adminCreatedCards),
  }),
);

// Define relationships for admin created cards table
export const adminCreatedCardsRelations = relations(
  adminCreatedCards,
  ({ one }) => ({
    packCreation: one(adminPackCreations, {
      fields: [adminCreatedCards.packCreationId],
      references: [adminPackCreations.id],
    }),
    category: one(adminPackCategories, {
      fields: [adminCreatedCards.categoryId],
      references: [adminPackCategories.id],
    }),
    owner: one(users, {
      fields: [adminCreatedCards.ownerId],
      references: [users.userId],
    }),
  }),
);
