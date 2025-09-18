import { BaseModel } from '../../../../../shared/models/base-model';
import { FormHeaderSectionGet } from './form-header-section-get';

export class FormHeaderAnswerUserComponent extends BaseModel {
    public hccTUserId: number;
    public hccTFormHeaderAnswerId: number;
    public hccTFormHeaderSectionComponentId: number;
    public order: number;
    public isSigned: boolean;
    public componentName: string;
    public sectionName: string;
    public sectionId: number;
    public sections: Array<FormHeaderSectionGet> = new Array<FormHeaderSectionGet>(); 
}