import { BaseModel } from '../../../../shared/models/base-model';
import { FormHeaderSectionComponent } from './form-header-section-component';
import { FormHeaderSectionRoles } from './form-header-section-roles';

export class FormHeaderSection extends BaseModel {
    name: string;
    formHeaderId: number;
    displayOrder: number;
    formHeaderSectionComponent: FormHeaderSectionComponent[];
    formHeaderSectionRoles: FormHeaderSectionRoles[];
}