import { BaseModel } from '../../../../shared/models/base-model';
import { FormHeaderSectionComponentAttachment } from './form-header-section-component-attachment';
import { FormHeaderSectionComponentOption } from './form-header-section-component-option';
import { FormHeaderSectionItemComponent } from './form-header-section-item-component';

export class FormHeaderSectionComponent extends BaseModel {
    formHeaderSectionId: number;
    formComponentId: number;
    controlName: string;
    styleClass: string;
    placeHolder: string
    displayName: string;
    displayOrder: number;
    isMandotory: boolean;
    isReferrd: boolean;
    itemName: string;
    formControlName: string;
    uniqueId: string;
    isOptionAvailable: boolean;
    optionDisplayName: string;
    optionIcon: string;
    referencedBranchingOption: any;
    isDeleted = false;

    dynamicReferenceHeaderSectionComponentId: number;
    formStaticReferenceComponentsId: number;
    referencingDisplayName: string;
    itemReferencedId: number;
    isRequiredOptionAvailable: boolean;

    formHeaderSectionComponentOption: FormHeaderSectionComponentOption[];
    formHeaderSectionItemComponentDetails: FormHeaderSectionItemComponent;
    formHeaderSectionComponentAttachment: Array<FormHeaderSectionComponentAttachment> = new Array<FormHeaderSectionComponentAttachment>();
}