import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { Telegraf } from 'telegraf';

import { FIREBASE_REGION } from './constants';
import { Logger } from './logger';
import { createCartagBot } from './bots/cartag';
import { createRandomizerBot } from './bots/randomizer';
import { createFundraiserBot } from './bots/fundraiser';

admin.initializeApp();

/**
 * Per-bot loggers — each bot's errors are tagged with its name in Firestore.
 */
const cartagLogger = new Logger('cartag');
const randomizerLogger = new Logger('randomizer');
const fundraiserLogger = new Logger('fundraiser');

/**
 * Bots are initialized once per instance and reused across warm invocations.
 */
const cartagBot = createCartagBot(cartagLogger);
const randomizerBot = createRandomizerBot(randomizerLogger);
const fundraiserBot = createFundraiserBot(fundraiserLogger);

/**
 * Wraps any Telegraf bot instance into a Firebase HTTPS webhook handler.
 * Webhook-level errors (outside Telegraf's own error handling) are logged to Firestore.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const makeWebhook = (bot: Telegraf<any>, logger: Logger) =>
    async (req: functions.https.Request, res: functions.Response) => {
        try {
            if (req.get('content-type') === 'application/json') {
                console.log('Processing request: ', JSON.stringify(req.body));
                await bot.handleUpdate(req.body);
                res.status(200).send('OK');
            } else {
                res.status(400).send('Invalid request');
            }
        } catch (e) {
            await logger.error('Webhook handler error', e, { body: req.body });
            res.status(200).send('OK');
        }
    };

const region = functions.region(FIREBASE_REGION);

export const cartagWebhook = region.https.onRequest(makeWebhook(cartagBot, cartagLogger));
export const randomizerWebhook = region.https.onRequest(makeWebhook(randomizerBot, randomizerLogger));
export const fundraiserWebhook = region.https.onRequest(makeWebhook(fundraiserBot, fundraiserLogger));
