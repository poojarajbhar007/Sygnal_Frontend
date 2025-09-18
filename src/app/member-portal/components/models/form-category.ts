import { BaseModel } from "../../../../shared/models/base-model";

export class FormCategory extends BaseModel {
    name: string;
    isCopyOptionAvailable: boolean;
    isCreatedAllowed: boolean;
    isNameChangeAllowed: boolean;
}