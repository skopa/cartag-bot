import { fmt, mention } from 'telegraf/format';

import { Bot } from '../bot';

/**
 * /random — picks a random member from the chat and tags them.
 */
export const onRandom = (bot: Bot) => bot
    .command('random', async (ctx) => {
        const member = await ctx.members.getRandomMember(ctx.chat.id);

        if (!member) {
            await ctx.reply('No members found for this chat.');
            return;
        }

        const tag = member.username
            ? fmt`@${member.username}`
            : mention(member.first_name, member.user_id);

        await ctx.reply(fmt`${tag}, you are next for donate`.text);
    });
