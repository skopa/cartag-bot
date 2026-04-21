import { Message, User } from '@telegraf/types';
import { message } from 'telegraf/filters';

import { Bot, BotContext } from '../bot';
import { Commands, getCommandsMenu, ukrToEng } from '../utils';

type ActionHandler = (ctx: BotContext, message: Message.TextMessage, user: User) => Promise<void>;

const handleBack: ActionHandler = async (ctx) => {
    await ctx.reply('Returning home', getCommandsMenu());
};

const handleRemove: ActionHandler = async (ctx, msg, user) => {
    const plateToRemove = await ctx.licensePlateManager.getLicensePlateInfo(ukrToEng(msg.text));

    if (plateToRemove.exists && plateToRemove.user_id === user.id) {
        await ctx.licensePlateManager.removeLicensePlate(plateToRemove.plate);
        await ctx.reply('License plate was removed successfully.', getCommandsMenu());
        return;
    }

    if (!plateToRemove.exists) {
        console.info('Selected license plate not found.', JSON.stringify({ plateToRemove, user }));
        return;
    }

    await ctx.reply('License plate does not owned by you.');
};

const handleAdd: ActionHandler = async (ctx, msg, user) => {
    const plateToAdd = await ctx.licensePlateManager.getLicensePlateInfo(ukrToEng(msg.text));

    if (!plateToAdd.exists) {
        await ctx.licensePlateManager.addLicensePlate(user.id, plateToAdd.plate);
        await ctx.reply('License plate added successfully.', getCommandsMenu());
    } else {
        await ctx.reply('License plate already exists.', getCommandsMenu());
    }

    const toAddLeft = ((ctx.session.candidates as string[]) || [])
        .filter((plate: string) => plate !== plateToAdd.plate);

    if (toAddLeft.length > 0) {
        ctx.session.action = Commands.ADD;
        ctx.session.candidates = toAddLeft;
    } else {
        delete ctx.session.candidates;
    }
};

const actionHandlers: Partial<Record<Commands, ActionHandler>> = {
    [Commands.BACK]: handleBack,
    [Commands.REMOVE]: handleRemove,
    [Commands.ADD]: handleAdd,
};

/**
 * Raw text processing
 * @param bot
 */
export const onText = (bot: Bot) => bot
    .on(message('text'), async (ctx) => {
        const msg: Message.TextMessage = ctx.message;
        const user: User = ctx.from;

        if (!msg || !user || !ctx.session?.action) {
            console.warn('Invalid request', JSON.stringify({ message: msg, user, session: ctx.session }));
            return;
        }

        const { action } = ctx.session;
        delete ctx.session.action;

        const handler = actionHandlers[action as Commands];

        if (!handler) {
            console.warn('Unexpected action', JSON.stringify({ action, message: msg }));
            return;
        }

        await handler(ctx, msg, user);
    });
