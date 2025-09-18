import { OnInit, Component, Input, SimpleChanges, ViewChild, ElementRef } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup } from '@angular/forms';
import SignaturePad from 'signature_pad';
import * as _ from 'underscore';
import { ComponentBase } from '../common/component-base.component';
import { FormHeaderViewAnswerDetails } from '../models/form-header-view-answer-details';

@Component({
    selector: 'signature-pad-form-directive',
    templateUrl: './signature-pad-form.component.html',
    styleUrls: ['./signature-pad-form.component.scss']
})

export class SignaturePadComponent extends ComponentBase implements OnInit {

    @ViewChild('canvas', { static: true }) canvas: ElementRef;
    @Input() value: UntypedFormGroup;
    @Input() inputParams: Array<any>;
    @Input() isClientForm: boolean = false;
    @Input() isFormSubmitted: boolean = false;

    isView = false;
    savedSignatureLoaded = false;
    controllerName: string;
    signaturePad: SignaturePad;

    constructor(public fb: UntypedFormBuilder) { super(fb) }

    ngOnInit(): void {
        this.load();
    }

    load() {
        this.signaturePad = new SignaturePad(this.canvas.nativeElement);
        this.controllerName = this.value.get('formHeaderSectionComponentId').value;
        this.setViewMode();
        this.addBranchingControllers(this.value);
        this.subscribeEvent();
    }

    subscribeEvent() {
        this.value.get([this.controllerName]).valueChanges.subscribe(x => { if (x === null) { this.clearSignaturePad(); } });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['inputParams']) {
            this.setViewMode();
            this.changeSignaturePadEnableStatus();
        }
        if (changes['isFormSubmitted']['currentValue']) {
            this.value.get([this.value.value.formHeaderSectionComponentId]).markAllAsTouched();
        }
    }

    setViewMode() {
        if (!this.value.get('isSignatureView').value === true) {
            if (this.inputParams && this.inputParams['isViewMode'])
                this.isView = true;
            else
                this.isView = false;
        }
        else {
            if (this.value.get('isEnabled').value === true && this.value.get('isSigned').value === false) this.isView = false;
            else this.isView = true;
        }
    }

    changeSignaturePadEnableStatus() {
        if (this.signaturePad) {
            if (this.isView)
                this.signaturePad.off();
            else
                this.signaturePad.on();
        }
    }

    loadSignature() {
        this.controllerName = this.value.get('formHeaderSectionComponentId').value;
        this.bindModel();
    }

    bindModel() {
        const answers = this.value.get('formHeaderViewAnswerDetails').value;
        if (answers !== undefined && answers !== null && answers.length > 0) {
            this.signaturePad.fromDataURL(atob(answers[0].answerValue));
            this.value.get([this.controllerName]).patchValue(answers[0].answerValue);
        }
    }

    ngAfterViewInit() {
        this.changeSignaturePadEnableStatus();

        //displaying saved signatures
        this.loadSignature();
    }

    drawComplete() {
        // will be notified of onEnd event
        this.controllerName = this.value.get('formHeaderSectionComponentId').value;

        const answers = this.value.get('formHeaderViewAnswerDetails').value;
        if (answers !== undefined && answers !== null && answers.length > 0) {
            answers[0].answerValue = btoa(this.signaturePad.toDataURL());
        } else {
            const anwerDetails = new Array<FormHeaderViewAnswerDetails>();
            const newAnswer = new FormHeaderViewAnswerDetails();
            newAnswer.answerValue = btoa(this.signaturePad.toDataURL());
            newAnswer.formHeaderSectionComponentId = parseInt(this.controllerName);
            newAnswer.isActive = true;
            anwerDetails.push(newAnswer);
            this.value.get('formHeaderViewAnswerDetails').patchValue(anwerDetails);
        }
        this.value.get([this.controllerName]).patchValue(btoa(this.signaturePad.toDataURL()));

    }

    drawStart() {
        // will be notified of onBegin event
    }

    clearSignaturePad() {
        //clearing signature pad
        this.signaturePad.clear();
        this.value.get([this.value.value.formHeaderSectionComponentId]).patchValue(null);
    }
}