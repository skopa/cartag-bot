import { SubscriptionConfig } from './subscription-manager.interfaces';
import { BOT_USERNAME } from '../../constants';

/**
 * Base subscriptions configuration
 */
export const baseSubscription: SubscriptionConfig = {
    free_recognitions_per_month: 100,
    default_ads_text: `Don't wait, add your plate ${BOT_USERNAME}`,
};
