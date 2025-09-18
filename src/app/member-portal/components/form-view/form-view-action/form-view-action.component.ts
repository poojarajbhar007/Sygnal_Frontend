import { Component, EventEmitter, Input, OnInit, Output, SimpleChanges } from '@angular/core';
import { Location } from '@angular/common';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { FormHeaderView } from '../../models/form-header-view';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { DataService } from '../../../../../shared/services/global/data.service';
import { finalize } from 'rxjs/operators';
import { UntypedFormArray, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { FormHeaderStatus } from '../../../../../shared/constants/constant';
import * as _lodash from 'lodash';
import { FormTemplateViewDialogComponent } from '../form-template-view-dialog/form-template-view-dialog.component';
import { FormSignatureDialogComponent } from '../form-signature-dialog/form-signature-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { Subscription, timer } from 'rxjs';
import { map } from 'rxjs/operators';



@Component({ selector: 'form-view-action-directive', templateUrl: './form-view-action.component.html', })

export class FormViewActionsComponent implements OnInit {

    @Input() id: number;
    @Input() formHeaderId: number;
    @Input() inputParams: Array<any>;
    @Input() formGroup: UntypedFormGroup;

    @Output() saveClick = new EventEmitter();
    @Output() cancelClick = new EventEmitter();
    @Output() submitClick = new EventEmitter();
    @Output() editClick = new EventEmitter();
    @Output() reviewClick = new EventEmitter();

    public formHeaderView: FormHeaderView;
    public isView = false;
    public isFormDisabled = false;
    public isShowButton = true;
    public isChild = true;
    autoSaveEnabled: boolean = false;
    autoSaveInterval: number = 0;
    lastModifiedDateTime: any = '';
    private formStatusId = FormHeaderStatus.Draft;
    private previosId = 0;
    private saveClicked = false;
    private checkValid = false;
    private languageFileObject: any;
    timerSubscription: Subscription;

    constructor(private location: Location
        , private blockUIService: UILoaderService
        , private configService: Configuration
        , private _dataService: DataService
        , private dialog: MatDialog
        , private notificationService: NotificationHandlerService) {
        this.languageFileObject = this.configService.languageFileObject;
    }

    ngOnInit() {
        this.formGroup.addControl('isShowActionView', new UntypedFormControl(true));
        if (this.formGroup.get('isChild')?.value !== undefined) {
            this.isChild = this.formGroup.get('isChild')?.value;
        }
        this.previosId = _lodash.cloneDeep(this.id);
        if (this.inputParams && !this.inputParams['showSave']) { this.isShowButton = false; }
        if (this.inputParams) { this.isView = this.inputParams['isViewMode']; }
        this.isFormDisabled = this.isView;
        this.retrieveFormIntilizationData();
        this.subscribe();


    }
    autoSave() {
        if (!this.timerSubscription && this.autoSaveEnabled && this.autoSaveInterval > 0 && this.isFormDisabled) {
            this.timerSubscription = timer(0, 1000 * this.autoSaveInterval).pipe(
                map(() => {
                    if (this.formGroup.dirty) {
                        this.save();
                    }
                })
            ).subscribe();
        }
    }
    subscribe() {
        this.formGroup.statusChanges.subscribe(v => { if (v === 'INVALID') { this.checkValid = true; } });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['inputParams']) {
            this.isView = this.inputParams['isViewMode'];
        }

        if (this.previosId !== this.id && changes['id']) {
            if (this.id > 0) {
                this.previosId = _lodash.cloneDeep(this.id);
                this.retrieveFormIntilizationData();
            }
        }
    }

    retrieveFormIntilizationData() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderViewController + 'GetFormHeaderView';
        const params = {
            formHeaderId: this.formHeaderId,
            formAnswerId: this.id,
            isView: this.isView
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.formHeaderView = _lodash.cloneDeep(data.returnObject);
                        this.autoSaveEnabled = data.returnObject.isAutoSave;
                        this.autoSaveInterval = data.returnObject.autoSaveTime;
                        this.lastModifiedDateTime = data.returnObject.lastModifiedDateTime;
                        if (!(this.formHeaderView.statusId === FormHeaderStatus.Draft)) {
                            this.isFormDisabled = true;
                            this.isView = true;
                        }
                        if (!this.isFormDisabled && !this.formHeaderView.isFormCanEdit) { this.isFormDisabled = true; }
                        this.formStatusId = this.formHeaderView.statusId;
                        this.formGroup.get('formStatusId')?.patchValue(this.formStatusId);
                        this.formGroup.get('formStatus')?.patchValue(this.formHeaderView.status);
                        this.formGroup.get('formCanEdit')?.patchValue(this.formHeaderView.isFormCanEdit);
                        this.autoSave();
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }


    save() { this.saveClick.emit(); this.saveClicked = true; this.autoSave(); }

    submit() { this.submitClick.emit(); }

    cancel() { this.cancelClick.emit(); }

    edit() { this.editClick.emit(); }

    review() { this.reviewClick.emit(); }

    navigateToBack() { this.location.back(); }

    //#region Dialog

    openTemplateDialog() {

        if (this.id > 0) {
            this.dialog.open(FormTemplateViewDialogComponent, {
              data: {
                formHeaderId: this.formHeaderId,
                formHeaderAnswerId: this.id,
              },
              width: '48%',
              height: '100%',
              position: { right: '0', top: '0' }
            });
        }
    }

    openFormSignatureDialog(isView = false) {

        const self = this;
        function openDialog() {
            self.dialog.open(FormSignatureDialogComponent, { data: { 'formHeaderId': self.formHeaderId, 'formHeaderAnswerId': self.id, 'isView': isView } });
            this.formGroup.get('isSendForApproveClicked')?.patchValue(false);
        }
        this.formGroup.get('isSendForApproveClicked')?.patchValue(true);


        if (this.id > 0) {
            if (isView) { openDialog(); }
            else {
                if (this.formGroup.valid) {
                    if (this.checkValid && this.saveClicked || (!this.checkValid)) {
                        if (this.validateSignatures()) { openDialog(); }
                        else {
                            this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Common.WarningMessage.SignatureRequired, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Warning });
                        }
                    }
                    else {
                        this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Common.WarningMessage.SaveRequired, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Warning });
                    }
                }
                else {
                    this.formValidation(this.formGroup);
                    this.checkValid = true;
                }
            }
        }

        this.saveClicked = false;
    }

    validateSignatures(): boolean {
        let returnVal = false;

        const formHeaderSections = this.formGroup.get('formHeaderSection') as UntypedFormArray;
        formHeaderSections.controls.forEach((sectionFormGroup: UntypedFormGroup) => {
            const componentFormGroups = sectionFormGroup.get('formHeaderViewSectionComponent') as UntypedFormArray;
            const signatureControllers = componentFormGroups.controls.filter(function (a: UntypedFormGroup) { return (a.get('formComponentId').value === 4 && a.get('isVisible').value === true) });
            if (signatureControllers !== undefined && signatureControllers !== null && signatureControllers.length > 0) {
                returnVal = true;
                return;
            }
        });

        return returnVal;
    }

    //#endregion


    formValidation(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.formValidation(control); }
        });
    }
    ngOnDestroy(): void {
        if (this.timerSubscription)
            this.timerSubscription.unsubscribe();
    }
}