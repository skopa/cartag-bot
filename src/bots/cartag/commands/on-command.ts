import { Bot } from '../bot';
import { assertPrivateChat } from '../../../middlewares';
import { Commands, STATS_CMD, getCommandsMenu, getPlatesMenu, clearMenu } from '../utils';

/**
 * On Defined command reaction
 * @param bot
 */
export const onCommand = (bot: Bot) => bot
    .start(async (ctx) => {
        if (!await assertPrivateChat(ctx)) return;
        await ctx.reply('Welcome to the bot. Here You can manage your license plates.', getCommandsMenu());
    })

    .hears(Commands.LIST, async (ctx) => {
        if (!await assertPrivateChat(ctx)) return;
        const list = [...await ctx.licensePlateManager.getUserLicensePlates(ctx.from.id)];
        const message = list.join('\n') || 'No plates added yet.';
        await ctx.reply(message);
    })

    .hears(Commands.ADD, async (ctx) => {
        if (!await assertPrivateChat(ctx)) return;
        ctx.session.action = Commands.ADD;
        await ctx.reply('Please type the plate number:');
    })

    .hears(Commands.REMOVE, async (ctx) => {
        if (!await assertPrivateChat(ctx)) return;
        const plates = [...await ctx.licensePlateManager.getUserLicensePlates(ctx.from.id)];

        if (plates.length === 0) {
            await ctx.reply('You have not plates.');
            return;
        }

        ctx.session.action = Commands.REMOVE;
        await ctx.reply('Select a plate to remove:', getPlatesMenu(plates));
    })

    .hears(Commands.BACK, async (ctx) => {
        if (!await assertPrivateChat(ctx)) return;
        delete ctx.session.action;
        delete ctx.session.context;
        await ctx.reply('Returning back', getCommandsMenu());
    })

    .command(STATS_CMD, async (ctx) => {
        const subscription = ctx.subscription.ref;
        const text = [
            'Bot usage stats and info:',
            'Status: ' + (subscription.active ? 'On' : 'Off'),
            'Chat id: ' + ctx.chat?.id,
            'Used recognitions: ' + subscription.recognitions_used,
            'Available recognitions: ' + (ctx.subscription.total - ctx.subscription.used),
            'Subscription active until: ' + (subscription.plan_valid_until?.toDate()?.toString() || 'No'),
        ];

        console.info('Stats', JSON.stringify(ctx.subscription));
        await ctx.reply(text.join('\n'), clearMenu());
    });
