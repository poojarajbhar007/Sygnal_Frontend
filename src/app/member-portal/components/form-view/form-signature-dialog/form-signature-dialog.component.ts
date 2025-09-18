import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { FormHeaderAnswerUserComponent } from '../../models/form-signature/form-answer-user-component';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { UntypedFormArray, UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { SignatureLogicFormHeaderAnswer } from '../../models/form-signature/signature-logic-form-header-answer';
import { moveItemInFormArray } from './move-item-in-form-array';
import { FormHeaderSectionGet } from '../../models/form-signature/form-header-section-get';
import { Location } from '@angular/common';
import { groupBy, GroupResult } from '@progress/kendo-data-query';

@Component({
    selector: 'form-signature-dialog',
    templateUrl: './form-signature-dialog.component.html',
    styleUrls: ['./form-signature-dialog.component.scss']
})

export class FormSignatureDialogComponent implements OnInit {

    public formHeaderAnswerId: number;
    public formHeaderId: number;
    public isView: boolean;
    public model = new SignatureLogicFormHeaderAnswer;
    public sectionList = new Array<FormHeaderSectionGet>();
    public signatureForm: UntypedFormGroup;
    public usersList = [];
    public users: GroupResult[];

    constructor(public dialogRef: MatDialogRef<FormSignatureDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , private fb: UntypedFormBuilder
        , private location: Location) {
        this.formHeaderId = data.formHeaderId;
        this.formHeaderAnswerId = data.formHeaderAnswerId;
        this.createForm();
        this.retrieveSections();
        this.retrieveUsers();
    }


    ngOnInit(): void { this.retrieve(); }

    retrieve() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderSignatureController + 'GetSignatureLogicFormHeaderAnswer';
        const params = { formHeaderAnswerId: this.formHeaderAnswerId };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) { this.model = data.returnObject; this.bind(); }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    retrieveSections() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderSignatureController + 'GetFormHeaderSections';
        const param = { formHeaderId: this.formHeaderId };
        this._dataService.getAllByGet<any>(actionUrl, param)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) { this.sectionList = data.returnObject; }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    retrieveUsers() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderSignatureController + 'GetUsers';
        const param = { formAnswerId: this.formHeaderAnswerId, formHeaderId: this.formHeaderId };
        this._dataService.getAllByGet<any>(actionUrl, param)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.usersList = data.returnObject;
                        //this.usersList = data.returnObject.filter(a => a.isActive === true);
                        //this.usersList = this.usersList.sort((a, b) => a.firstName.toLowerCase() > b.firstName.toLowerCase() ? 1 : -1);
                        this.users = groupBy(this.usersList, [{ field: 'userType' },]);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    createForm() {
        this.signatureForm = this.fb.group({
            hccTFormHeaderAnswerId: this.formHeaderAnswerId,
            isSignatureCompleted: new UntypedFormControl(),
            isFollowOrder: new UntypedFormControl(),
            isSignatureAssigned: new UntypedFormControl(),
            formHeaderAnswerUserSectionComponents: this.fb.array([]) //this.initFormHeaderSection(modelSection)
        });
    }

    save() {
        if (this.signatureForm.valid) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.formBuilderSignatureController;
            const model = this.signatureForm.getRawValue();
            this._dataService.add<any>(actionUrl, model)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            this.notificationService.sucess();
                            this.dialogRef.close();
                            window.location.reload();
                        }
                    }
                    else { this.notificationService.error(null); }
                }, () => { this.notificationService.error(null); });
        }
        else { this.formValidation(this.signatureForm); }
    }

    bind() {
        if (this.model !== null) {
            this.blockUIService.startBlockUILoader();
            this.signatureForm.get('isFollowOrder').setValue(this.model.isFollowOrder);
            this.signatureForm.get('isSignatureCompleted').setValue(this.model.isSignatureCompleted);
            this.signatureForm.get('isSignatureAssigned').setValue(this.model.isSignatureAssigned);
            if (!this.isView && this.model.isSignatureAssigned) { this.isView = true; }
            this.createformHeaderUserSectionComponents();
            this.blockUIService.stopBlockUILoader();
        }
    }

    createformHeaderUserSectionComponents() {
        const formHeaderAnswerUserSectionComponents = this.signatureForm.get('formHeaderAnswerUserSectionComponents') as UntypedFormArray;
        this.model.formHeaderAnswerUserSectionComponents.forEach(a => { formHeaderAnswerUserSectionComponents.push(this.userComponentFormGroup(a)); });
        if (this.isView) this.signatureForm.disable();
    }

    userComponentFormGroup(userSectionComponent: FormHeaderAnswerUserComponent): UntypedFormGroup {
        return this.fb.group({
            hccTUserId: new UntypedFormControl(userSectionComponent.hccTUserId === 0 ? '' : userSectionComponent.hccTUserId, Validators.required),
            hccTFormHeaderAnswerId: this.formHeaderAnswerId,
            hccTFormHeaderSectionComponentId: userSectionComponent.hccTFormHeaderSectionComponentId,
            order: userSectionComponent.order,
            isSigned: userSectionComponent.isSigned,
            componentName: userSectionComponent.componentName,
            sectionName: userSectionComponent.sectionName,
            sectionId: userSectionComponent.sectionId,
            sections: new UntypedFormControl(userSectionComponent.sections, Validators.required)
        });
    }

    get formHeaderAnswerUserSectionComponents(): UntypedFormArray {
        return this.signatureForm.get("formHeaderAnswerUserSectionComponents") as UntypedFormArray;
    }

    public isSectionSelected(id: number, componentFormGroup: UntypedFormGroup): boolean {
        return componentFormGroup.value.sections?.some(item => item.id === id);
    }

    drop(event: CdkDragDrop<string[]>) {
        moveItemInFormArray(
            this.formHeaderAnswerUserSectionComponents,
            event.previousIndex,
            event.currentIndex
        );
    }

    formValidation(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.formValidation(control); }
        });
    }

    public filterChange(filter: any): void {
        this.users = groupBy(this.usersList.filter((s) => s.displayName.toLowerCase().indexOf(filter.toLowerCase()) !== -1), [{ field: 'userType' },]);
    }

}