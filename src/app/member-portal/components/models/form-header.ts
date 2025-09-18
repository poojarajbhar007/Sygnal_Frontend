import { BaseModel } from "../../../../shared/models/base-model";
import { FormCategory } from "./form-category";
import { FormHeaderSection } from "./form-header-section";


export class FormHeader extends BaseModel {
    name: string;
    formCategoryId: number;
    isPending: boolean;
    formHeaderSection: FormHeaderSection[];
    parentFormCategroyId: number;
    assingedRoles: any;
    formCategory: FormCategory;
}
