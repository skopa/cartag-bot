import * as admin from 'firebase-admin';

/**
 * Subscription configuration
 */
export interface SubscriptionConfig {
    /**
     * Free recognitions per month
     */
    free_recognitions_per_month: number,

    /**
     * Default advertisement text
     */
    default_ads_text: string | null,
}

/**
 * Subscription firebase model
 */
export interface SubscriptionModel {
    /**
     * The start date of the month until which the plan_per_month is valid
     */
    plan_valid_until: null | admin.firestore.Timestamp,
    /**
     * Per month balance
     */
    plan_per_month: null | number,
    /**
     * Recognitions used balance
     */
    recognitions_used: number,
    /**
     * The start date of the month from which recognition_used is valid
     */
    recognitions_reset: admin.firestore.Timestamp,
    /**
     * Add the license plates to the message replay of not registered owners
     */
    show_plates_without_user: boolean,
    /**
     * Is bot is active for chat
     */
    active: boolean,
    /**
     * Indicate that chat is private
     */
    private: boolean
    /**
     * Preferred language
     */
    lang: 'ua' | 'en',
    /**
     * Advertisement text added to each replay message
     */
    ads_text: string | null | false,
}


export interface SubscriptionUsageModel {
    /**
     * User id who used (sent) a message
     */
    user: object | null,

    /**
     * Timestamp
     */
    timestamp: admin.firestore.Timestamp,

    /**
     * List of recognized plates
     */
    plates: string[];

    /**
     * Replays list
     */
    replays: object[];

    /**
     * Message text log
     */
    message: string;

    /**
     * Photo url
     */
    photo: string;
}

/**
 * Subscription object
 */
export interface Subscription {
    /**
     * Amount of used recognitions
     */
    used: number,
    /**
     * Total available per month recognitions
     */
    total: number,
    /**
     * Use recognitions
     * @param amount Amount to use
     */
    use: (usage: Omit<SubscriptionUsageModel, 'timestamp'>) => Promise<void>,
    /**
     * Reference to subscription model
     */
    ref: SubscriptionModel
    /**
     * Advertisement info
     */
    advertisement: {
        /**
         * Should be shown
         */
        show: boolean

        /**
         * Text to show
         */
        text: string | null,
    };
}
