import { Context, Telegraf } from 'telegraf';

import { FirestoreContext, SessionContext } from '../../middlewares';
import { MembersService } from './services/members.service';

export interface RandomizerServicesContext {
    members: MembersService;
}

/**
 * Randomizer bot context
 */
export type BotContext = Context & FirestoreContext & SessionContext & RandomizerServicesContext;

export type Bot = Telegraf<BotContext>;
