import { Injectable } from '@angular/core';
import { UntypedFormGroup } from '@angular/forms';

@Injectable()
export class FormHandlerService {

    formReset(formgroup: UntypedFormGroup) {
        for (let controller in formgroup.controls) {
            formgroup.get(controller).reset(undefined);
            formgroup.get(controller).markAsUntouched();
            formgroup.get(controller).markAsPristine();
            formgroup.get(controller).updateValueAndValidity();
        }
    }

    formValidation(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.formValidation(control); }
        });
    }

    refineFormData(dynamicFormData: any) {
        if (dynamicFormData && dynamicFormData.formHeaderSection) {
            dynamicFormData.formHeaderSection.forEach(section => {
                section.formHeaderViewSectionComponent.forEach(component => {
                    component.branchingSectionComponents = [];
                });
            });
            return dynamicFormData;
        }
    }

    scrollToError() {
        const firstElementWithError = document.querySelector('.hcc-form .ng-invalid');

        if (firstElementWithError) {
            firstElementWithError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

}