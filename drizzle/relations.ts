import { relations } from "drizzle-orm";
import { users, cards, transactions } from "./schema";

export const usersRelations = relations(users, ({ many }) => ({
  cards: many(cards),
  transactions: many(transactions),
}));

export const cardsRelations = relations(cards, ({ one, many }) => ({
  user: one(users, {
    fields: [cards.userId],
    references: [users.id],
  }),
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(users, {
    fields: [transactions.userId],
    references: [users.id],
  }),
  card: one(cards, {
    fields: [transactions.cardId],
    references: [cards.id],
  }),
}));
