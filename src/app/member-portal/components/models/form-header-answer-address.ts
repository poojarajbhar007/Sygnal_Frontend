import { BaseModel } from "../../../../shared/models/base-model";

export class FormHeaderAnswerAddress extends BaseModel {
    hccTFormHeaderAnswerId: number;
    hccTFormHeaderSectionId: number;
    hccTFormHeaderSectionComponentId: number;
    address: string;
    postalCode: string;
    state: string;
    suburb: string;
    vicinity: string;
    country: string;
    latitude: string;
    longitude: string;
    locality: string;
    street: string;
    sublocality: string;
}