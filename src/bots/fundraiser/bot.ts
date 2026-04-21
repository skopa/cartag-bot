import { Context, Telegraf } from 'telegraf';

import { FirestoreContext, SessionContext } from '../../middlewares';

/**
 * Fundraiser bot context
 */
export type BotContext = Context & FirestoreContext & SessionContext;

export type Bot = Telegraf<BotContext>;
