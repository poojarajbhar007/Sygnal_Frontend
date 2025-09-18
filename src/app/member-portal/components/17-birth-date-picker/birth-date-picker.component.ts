import { DatePipe } from '@angular/common';
import { Component, Input, OnInit, SimpleChanges } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup } from '@angular/forms';
import { Configuration } from '../../../../shared/utilities/configuration';
import { ComponentBase } from '../common/component-base.component';
import { FormHeaderViewAnswerDetails } from '../models/form-header-view-answer-details';
import { Constants } from '../../../../shared/constants/constant';

@Component({
    selector: 'birth-date-picker-directive',
    templateUrl: './birth-date-picker.component.html'
})

export class BirthDatePickerComponent extends ComponentBase implements OnInit {

    @Input() component: UntypedFormGroup;
    @Input() isClientForm: boolean = false;
    @Input() isFormSubmitted: boolean = false;

    private controllerName: string;
    public currentAge: string;
    public maxDate: Date = new Date();

    constructor(public configService: Configuration, public datepipe: DatePipe, public fb: UntypedFormBuilder) { super(fb) }

    ngOnInit(): void {
        this.load();
    }

    load() {
        this.controllerName = this.component.get('formHeaderSectionComponentId').value;
        this.bindModel();
        this.addBranchingControllers(this.component);
    }

    bindModel() {
        const answers = this.component.get('formHeaderViewAnswerDetails').value;
        const referenceValue = this.component.get('formStaticReferenceAnswer').value;
        if (answers !== undefined && answers !== null && answers.length > 0) {
            const date = new Date(answers[0].answerValue);
            this.component.get([this.controllerName]).patchValue(date);
            this.currentAge = this.calculateAge(date);
        }
        else if (referenceValue) {
            this.component.get([this.controllerName]).patchValue(new Date(referenceValue));
            const anwerDetails = new Array<FormHeaderViewAnswerDetails>();
            const newAnswer = new FormHeaderViewAnswerDetails();
            newAnswer.answerValue = this.datepipe.transform(referenceValue, Constants.DATE_FMT_BIRTH_DATE_PLICKER);;
            newAnswer.formHeaderSectionComponentId = parseInt(this.controllerName);
            newAnswer.isActive = true;
            anwerDetails.push(newAnswer);
            this.component.get('formHeaderViewAnswerDetails').patchValue(anwerDetails);
            this.currentAge = this.calculateAge(newAnswer.answerValue);
        }

    }

    onChange(value: Date) {
        if (value !== undefined || value !== null) {

            const newValue = this.datepipe.transform(value, Constants.DATE_FMT_BIRTH_DATE_PLICKER);
            const answers = this.component.get('formHeaderViewAnswerDetails').value;
            if (answers !== undefined && answers !== null && answers.length > 0) {
                answers[0].answerValue = newValue;
            } else {
                const anwerDetails = new Array<FormHeaderViewAnswerDetails>();
                const newAnswer = new FormHeaderViewAnswerDetails();
                newAnswer.answerValue = newValue;
                newAnswer.formHeaderSectionComponentId = parseInt(this.controllerName);
                newAnswer.isActive = true;
                anwerDetails.push(newAnswer);
                this.component.get('formHeaderViewAnswerDetails').patchValue(anwerDetails);
            }
            newValue ? this.currentAge = this.calculateAge(newValue) : this.currentAge = "";
        }
    }

    calculateAge(dateValue) {
        var today = new Date();
        var birthDate = new Date(dateValue);
        var age = today.getFullYear() - birthDate.getFullYear();
        var m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
        return age.toString();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['isFormSubmitted']['currentValue']) {
            this.component.get([this.component.value.formHeaderSectionComponentId]).markAllAsTouched();
        }
    }
}