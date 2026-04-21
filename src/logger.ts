import * as admin from 'firebase-admin';

const COLLECTION = 'logs';

type LogLevel = 'error' | 'warn';

interface LogEntry {
    timestamp: admin.firestore.Timestamp;
    bot: string;
    level: LogLevel;
    message: string;
    stack: string | null;
    context: object | null;
}

/**
 * Writes structured log entries to the Firestore `logs` collection.
 * Falls back to console-only if Firestore write fails.
 */
export class Logger {
    constructor(private readonly bot: string) {}

    async error(message: string, error?: unknown, context?: object): Promise<void> {
        const err = error instanceof Error ? error : new Error(String(error));
        console.error(`[${this.bot}] ${message}`, err.stack ?? err.message);
        await this.write('error', message, err, context);
    }

    async warn(message: string, context?: object): Promise<void> {
        console.warn(`[${this.bot}] ${message}`, context ?? '');
        await this.write('warn', message, undefined, context);
    }

    private async write(level: LogLevel, message: string, error?: Error, context?: object): Promise<void> {
        const entry: LogEntry = {
            timestamp: admin.firestore.Timestamp.now(),
            bot: this.bot,
            level,
            message,
            stack: error?.stack ?? null,
            context: context ?? null,
        };

        try {
            await admin.firestore().collection(COLLECTION).add(entry);
        } catch (e) {
            // Firestore unavailable — console is the last resort
            console.error(`[${this.bot}] Failed to write log entry to Firestore`, e);
        }
    }
}
