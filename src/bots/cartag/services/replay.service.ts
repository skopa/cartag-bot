import { ChatMember } from '@telegraf/types';
import { mention } from 'telegraf/format';

import { LicensePlateInfo, LicensePlateManagerService } from './license-plate-manager';

/**
 * Abstraction over Telegram chat member lookup (DIP)
 */
export interface IChatMemberProvider {
    getChatMember(chatId: number | string, userId: number): Promise<ChatMember>;
}

/**
 * License plate with user mention
 */
interface LicensePlateTag {
    plate: string;
    user_id: number | null;
    user_name: string | null;
    tag: string | null;
}


export class ReplayService {
    constructor(
        private telegram: IChatMemberProvider,
        private licensePlateManager: LicensePlateManagerService) {
    }

    /**
     * Get list of license plates with user tag for chat
     * @param chatId
     * @param recognition
     */
    async getReplaysList(chatId: number, recognition: string[]): Promise<LicensePlateTag[]> {
        const usersIds = await this.licensePlateManager.getUsersIds(recognition);
        const list = await Promise.all(usersIds.map((info) => this.getUserTag(chatId, info)));
        console.info('Replay content', JSON.stringify({ recognition, usersIds, list }));
        return list;
    }

    private async getUserTag(chatId: number, document: LicensePlateInfo): Promise<LicensePlateTag> {
        if (!document.exists || document.user_id === null) {
            return { plate: document.plate, tag: null, user_id: null, user_name: null };
        }

        const member = await this.telegram.getChatMember(chatId, document.user_id).catch(() => null);

        if (!member || !member.user) {
            return { plate: document.plate, tag: null, user_id: null, user_name: null };
        }

        const tag = member.user.username
            ? `@${member.user.username}`
            : mention(member.user.first_name, member.user.id).text;

        return { plate: document.plate, tag, user_id: member.user.id, user_name: member.user.first_name };
    }
}
