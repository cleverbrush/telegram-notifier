import {
    boolean,
    type InferType,
    number,
    object,
    string
} from '@cleverbrush/schema';
import { endpoint } from '@cleverbrush/server';

const HttpUrlSchema = string().url(
    { protocols: ['http', 'https'] },
    'must be an absolute http or https URL'
);

export const PrReadyBodySchema = object({
    project: string()
        .nonempty('project is required')
        .maxLength(120, 'project is too long'),
    prUrl: HttpUrlSchema.maxLength(2048, 'prUrl is too long'),
    environmentUrl: HttpUrlSchema.maxLength(2048, 'environmentUrl is too long'),
    summary: string()
        .nonempty('summary is required')
        .maxLength(1000, 'summary is too long')
}).schemaName('PrReadyBody');

export const PrReadyResponseSchema = object({
    ok: boolean(),
    messageId: number()
}).schemaName('PrReadyResponse');

export const HealthResponseSchema = object({
    ok: boolean()
}).schemaName('HealthResponse');

export type PrReadyBody = InferType<typeof PrReadyBodySchema>;

export const HealthEndpoint = endpoint
    .get('/health')
    .responses({ 200: HealthResponseSchema });

export const PrReadyEndpoint = endpoint
    .post('/v1/pr-ready')
    .body(PrReadyBodySchema)
    .responses({ 200: PrReadyResponseSchema });
