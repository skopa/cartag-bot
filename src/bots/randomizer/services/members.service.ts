import * as admin from 'firebase-admin';

const COLLECTION = 'randomizer';
const MEMBERS_SUBCOLLECTION = 'members';

export interface MemberModel {
    user_id: number;
    username: string | null;
    first_name: string;
}

export class MembersService {
    constructor(private firestore: admin.firestore.Firestore) {}

    /**
     * Returns a random member from the chat's member list, or null if the list is empty.
     */
    async getRandomMember(chatId: number): Promise<MemberModel | null> {
        const snapshot = await this.firestore
            .collection(COLLECTION)
            .doc(chatId.toString())
            .collection(MEMBERS_SUBCOLLECTION)
            .get();

        if (snapshot.empty) return null;

        const members = snapshot.docs.map((doc) => doc.data() as MemberModel);
        return members[Math.floor(Math.random() * members.length)];
    }
}
