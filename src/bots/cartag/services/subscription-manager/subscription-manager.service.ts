import * as admin from 'firebase-admin';
import {
    Subscription,
    SubscriptionConfig,
    SubscriptionModel,
    SubscriptionUsageModel,
} from './subscription-manager.interfaces';
import { baseSubscription } from './subscription-manager.config';

/**
 * Subscriptions collection
 */
const FIRESTORE_COLLECTION = 'subscriptions';

/**
 * Subscription recognitions collection
 */
const FIRESTORE_SUB_COLLECTION_RECOGNITIONS = 'recognitions';

/**
 * DocumentData shortcut
 */
declare type DocumentData = FirebaseFirestore.DocumentSnapshot<FirebaseFirestore.DocumentData>;

/**
 * Chat type
 */
declare type ChatType = 'group' | 'private' | 'supergroup' | 'channel';

/**
 * Subscription manager service
 */
export class SubscriptionManagerService {
    constructor(
        private firestore: admin.firestore.Firestore,
        private configs: SubscriptionConfig = baseSubscription) {
    }

    /**
     * Use chat subscription balance
     */
    async getSubscription(chatId: number, chatType: ChatType): Promise<Subscription> {
        const subscription = await this.getSubscriptionDocument(chatId.toString(), chatType);
        const document: SubscriptionModel = subscription.data() as SubscriptionModel;
        const total = this.getBalance(document.plan_per_month);
        const used = document.recognitions_used;

        return {
            used,
            total,
            use: (usage) => this.useBalance(subscription, usage),
            advertisement: this.getAdvertisement(document.ads_text),
            ref: document,
        };
    }

    /**
     * Get group subscription information
     */
    private async getSubscriptionDocument(chatId: string, chatType: ChatType): Promise<DocumentData> {
        return await this.firestore.runTransaction(async (transaction) => {
            const docSnapshot = await this.firestore
                .collection(FIRESTORE_COLLECTION)
                .doc(chatId)
                .get();

            if (!docSnapshot.exists) {
                transaction.set(docSnapshot.ref, this.getInitialData(chatType));
                return await docSnapshot.ref.get();
            } else {
                const data = docSnapshot.data() as SubscriptionModel;
                const nowDate = new Date();
                const monthStart = new Date(nowDate.getFullYear(), nowDate.getMonth(), 1, 0, 0, 0);
                const update: Partial<SubscriptionModel> = {};

                if (data.recognitions_reset.toMillis() < monthStart.getTime()) {
                    update.recognitions_reset = admin.firestore.Timestamp.fromDate(monthStart);
                    update.recognitions_used = 0;
                }

                if (data.plan_per_month &&
                    data.plan_valid_until &&
                    data.plan_valid_until?.toMillis() < Date.now()) {
                    update.plan_per_month = null;
                    update.plan_valid_until = null;
                }

                if (Object.keys(update).length) {
                    transaction.update(docSnapshot.ref, update);
                    return await docSnapshot.ref.get();
                }

                return docSnapshot;
            }
        });
    }

    /**
     * Use balance transaction. At this moment model data is checked.
     * The last action to do is check if recognitions left and use one.
     * @param subscription Subscription firebase document data
     * @param usage
     * @private
     */
    private async useBalance(
        subscription: DocumentData,
        usage: Omit<SubscriptionUsageModel, 'timestamp'>,
    ): Promise<void> {
        await this.firestore.runTransaction(async (transaction) => {
            const documentSnapshot = await transaction.get(subscription.ref);
            const document: SubscriptionModel = documentSnapshot.data() as SubscriptionModel;
            const total = this.getBalance(document.plan_per_month);
            const currentUsed = document.recognitions_used;

            if (currentUsed < total) {
                transaction.update(documentSnapshot.ref, { recognitions_used: currentUsed + 1 });
                console.info(`Chat (${documentSnapshot.id}) Balance used ${currentUsed + 1}/${total}`);
            }

            const recognitionRef = subscription.ref
                .collection(FIRESTORE_SUB_COLLECTION_RECOGNITIONS)
                .doc(Date.now().toString());

            transaction.set(recognitionRef, { ...usage, timestamp: admin.firestore.Timestamp.now() });
        });
    }

    /**
     * Get valid balance
     * @param planPerMonth
     */
    private getBalance = (planPerMonth: number | null) => (planPerMonth || this.configs.free_recognitions_per_month);

    /**
     * Get advertisement info
     * @param ads
     */
    private getAdvertisement = (ads: string | false | null): { show: boolean, text: string | null } => ({
        show: ads !== false,
        text: ads || this.configs.default_ads_text,
    });

    /**
     * Get initial document data
     */
    private getInitialData = (type: ChatType): SubscriptionModel => ({
        plan_valid_until: null,
        plan_per_month: null,
        active: true,
        ads_text: this.configs.default_ads_text,
        recognitions_reset: admin.firestore.Timestamp.now(),
        recognitions_used: 0,
        show_plates_without_user: true,
        private: type === 'private',
        lang: 'en',
    });
}
