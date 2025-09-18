import { FormHeaderAnswerAddress } from './form-header-answer-address';
import { FormHeaderViewSectionItemComponent } from './form-header-section-item-component-details';
import { FormHeaderViewAnswerDetails } from "./form-header-view-answer-details";
import { FormHeaderViewSectionComponentAttachment } from './form-header-view-section-component-attachment';
import { FormHeaderViewSectionComponentOption } from "./form-header-view-section-component-option";

export class FormHeaderViewSectionComponent {
    formHeaderSectionId: number;
    formHeaderSectionComponentId: number;
    formComponentId: number;
    displayName: string;
    displayOrder: number;
    isMandotory: boolean;
    isReferrd: boolean;
    isBranching: boolean;
    formStaticReferenceAnswer: string;
    parentFormHeaderSectionComponentId: number;
    parentFormHeaderSectionComponentOptionId: number;
    formComponentBranchingNodeTypeId: number;
    parentFormComponentBranchingNodeTypeId: number;
    isHaveEndForm: boolean;
    formHeaderViewSectionComponentOption: FormHeaderViewSectionComponentOption[];
    formHeaderViewAnswerDetails: FormHeaderViewAnswerDetails[];
    branchingSectionComponents: FormHeaderViewSectionComponent[];
    formHeaderViewAnswerGridDetails: any[];
    formHeaderViewAnswerAttachmentDetails: any[];
    dynamicReferenceHeaderSectionComponentId: number;
    formStaticReferenceComponentsId: number;
    referenceUserId: number;
    formHeaderAnswerAddress: FormHeaderAnswerAddress;
    formHeaderAnswerArray: any[];
    isSigned: boolean;
    isEnabled: boolean;
    isSignatureView: boolean;
    referencedItemDetails: FormHeaderViewSectionItemComponent[];
    formHeaderViewSectionComponentAttachment: FormHeaderViewSectionComponentAttachment[];
}