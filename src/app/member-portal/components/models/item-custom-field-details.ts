import { ItemCustomFieldOptionDetailsComponent } from "./item-custom-field-option-details";

export class ItemCustomFieldDetailsComponent {
    id: number;
    customFieldTypeId: number;
    fieldName: string;
    customFieldOptions: ItemCustomFieldOptionDetailsComponent[];
    formHeaderSectionComponentId: number;
    itemCustomFieldsOptionId: number;
    itemCustomFieldTextValue: string;
}