/**
 * AUTONOMOUS MODE — Validation Layer Registry
 *
 * All 20 validation layers as defined in the spec.
 * Each layer: number, name, classification, applicable types, method.
 */
export type LayerClassification = 'REQUIRED' | 'OPTIONAL';
export interface ValidationLayer {
    layer: number;
    name: string;
    classification: LayerClassification;
    description: string;
    method: string;
    applicableWhen: string;
    passDefinition: string;
    failDefinition: string;
}
export declare const VALIDATION_LAYERS: ReadonlyArray<ValidationLayer>;
/**
 * Get a validation layer by number.
 */
export declare function getLayer(layerNum: number): ValidationLayer | undefined;
/**
 * Get all required layers.
 */
export declare function getRequiredLayers(): ValidationLayer[];
/**
 * Get all optional layers.
 */
export declare function getOptionalLayers(): ValidationLayer[];
//# sourceMappingURL=layer-registry.d.ts.map