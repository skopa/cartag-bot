import { Message, User } from '@telegraf/types';
import { message } from 'telegraf/filters';
import { bold, fmt, italic } from 'telegraf/format';

import { Bot, BotContext } from '../bot';
import { RECOGNITION_REPLY_LABEL } from '../constants';
import { Commands, getPlatesMenu } from '../utils';


const buildAdsText = (ctx: BotContext): string => {
    const { advertisement } = ctx.subscription;
    return advertisement.show ? `\n\n>${italic`${advertisement.text}`.text}` : '';
};

const handleGroupPhoto = async (
    ctx: BotContext,
    photoMessage: Message.PhotoMessage,
    photoUrl: string,
): Promise<void> => {
    const plates = await ctx.recognition.recognizePlates(photoUrl);
    const replays = await ctx.replays.getReplaysList(photoMessage.chat.id, plates);

    const combinedMentions = replays
        .filter(({ tag }) => !!tag || ctx.subscription.ref.show_plates_without_user)
        .map(({ plate, tag }) => (tag ? fmt`${plate} ${tag}` : fmt`${plate}`).text)
        .join(', ');

    await ctx.subscription.use({
        user: photoMessage.from || null,
        photo: photoUrl,
        plates,
        replays,
        message: combinedMentions,
    });

    const ads = buildAdsText(ctx);
    await ctx.reply(
        fmt`${bold`${RECOGNITION_REPLY_LABEL}`}${combinedMentions}${ads}`,
        { reply_to_message_id: photoMessage.message_id },
    );
};

const handlePrivatePhoto = async (
    ctx: BotContext,
    photoMessage: Message.PhotoMessage,
    photoUrl: string,
): Promise<void> => {
    const candidates = await ctx.recognition.recognizeCandidates(photoUrl);
    const plateInfos = await ctx.licensePlateManager.getUsersIds([...candidates.keys()]);

    const registeredPlates = plateInfos.filter(({ exists }) => exists).map(({ plate }) => plate);
    const newPlates = plateInfos.filter(({ exists }) => !exists).map(({ plate }) => plate);

    console.info('Adding from photo', JSON.stringify({ candidates, registeredPlates, newPlates }));

    ctx.session.action = Commands.ADD;
    ctx.session.candidates = newPlates;

    const newPlatesList = newPlates
        .map((plate) => ({ plate, chance: (candidates.get(plate) || 0) * 100 }))
        .sort((a, b) => b.chance - a.chance)
        .map(({ plate, chance }) => plate + ': ' + chance.toFixed(2) + '%')
        .join('\n');

    const registeredPlatesText = registeredPlates.length
        ? fmt`List of already added:\n${registeredPlates.join('\n')}\n\n`
        : fmt``;

    const newPlatesText = newPlatesList.length
        ? fmt`Choose the plates to add from all recognized license plates:\n${newPlatesList}\n\n`
        : fmt`No license plates to add.`;

    const combinedMessage = fmt`${registeredPlatesText.text}${newPlatesText.text}`.text;

    await ctx.subscription.use({
        user: photoMessage.from || null,
        photo: photoUrl,
        plates: Array.from(candidates.keys()),
        replays: [],
        message: combinedMessage,
    });

    await ctx.reply(combinedMessage, getPlatesMenu(newPlates));
};


/**
 * On Photo reaction
 * @param bot
 */
export const onPhoto = (bot: Bot) => bot
    .on(message('photo'), async (ctx) => {
        const photoMessage = ctx.message as Message.PhotoMessage;
        const photo = photoMessage.photo.pop();
        const user = ctx.from as User;

        if (!photo) {
            await ctx.reply('Photo not found.');
            return;
        }

        if (!user) {
            console.warn('User was not found.');
            return;
        }

        if (!ctx.subscription.ref.active) {
            console.info(`Bot is deactivated for group: ${ctx.chat.id}`);
            return;
        }

        if (ctx.subscription.used >= ctx.subscription.total) {
            const ads = buildAdsText(ctx);
            await ctx.reply(fmt`No recognitions left. All ${ctx.subscription.total} turns were used.${ads}`, {
                reply_to_message_id: photoMessage.message_id,
            });
            return;
        }

        const photoUrl = (await ctx.telegram.getFileLink(photo.file_id)).toString();
        console.info('Photo url: ', photoUrl);

        if (!ctx.subscription.ref.private) {
            return handleGroupPhoto(ctx, photoMessage, photoUrl);
        }

        return handlePrivatePhoto(ctx, photoMessage, photoUrl);
    });
