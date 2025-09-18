import { BaseModel } from '../../../../shared/models/base-model';

export class FormHeaderSectionComponentOption extends BaseModel {
    formHeaderSectionComponentId: number;
    name: string;
    icon: string;
    placeHolder: string;
    displayOrder: number;
    controllerName: string;
    isSubComponentAvailable: boolean;
    formControlName: string;
    uniqueId: string;
    referencedBranchingOption: any;
}
