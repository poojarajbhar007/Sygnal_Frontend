import { ItemCustomFieldDetailsComponent } from "./item-custom-field-details";
import { ItemSecondaryDetailsComponent } from "./item-secondary-details";

export class FormHeaderViewSectionItemComponent {
    id: number;
    itemTypeId: number;
    itemTypeName: string;
    itemName: string;
    issuedDateRequired: boolean;
    expirationDateRequired: boolean;
    customFieldsNotRequired: boolean;
    secondariesNotRequired: boolean;
    uploadEvidenceNotRequired: boolean;
    customFieldDetails: ItemCustomFieldDetailsComponent[];
    secondaryDetails: ItemSecondaryDetailsComponent[];
    issuedDate: Date;
    expirationDate: Date;
    formHeaderAnswerId: number;
    formHeaderSectionComponentId: number;
}