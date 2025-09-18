import { FormHeaderViewSectionComponent } from "./form-header-view-section-component";

export class FormHeaderViewSection {
    id: number;
    formName: string;
    sectionName: string;
    formHeaderId: number;
    formHeaderSectionId: number;
    isCreatedAllowed: boolean;
    sectionDisplayOrder: number;
    isComponentRetrieved: boolean;
    isExpanded: boolean;
    formHeaderViewSectionComponent: FormHeaderViewSectionComponent[];
}