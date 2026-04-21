import { Context, Markup } from 'telegraf';

const PRIVATE_CHAT_ONLY_MESSAGE = 'The commands are available only for private chats!';

/**
 * Returns false and sends an error reply if the chat is not private.
 * Use as a guard at the top of command handlers.
 */
export const assertPrivateChat = async (ctx: Context): Promise<boolean> => {
    if (ctx.chat?.type !== 'private') {
        await ctx.reply(PRIVATE_CHAT_ONLY_MESSAGE, Markup.removeKeyboard());
        return false;
    }
    return true;
};
