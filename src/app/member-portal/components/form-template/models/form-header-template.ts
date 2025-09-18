import { BaseModel } from '../../../../../shared/models/base-model';
import { FormHeaderTemplateRole } from './form-header-template-role';

export class FormHeaderTemplate extends BaseModel {
    templateName: string;
    hccTFormHeaderId: number;
    emailSubject: string;
    template: string;
    formHeaderTemplateRole: FormHeaderTemplateRole[];
}
