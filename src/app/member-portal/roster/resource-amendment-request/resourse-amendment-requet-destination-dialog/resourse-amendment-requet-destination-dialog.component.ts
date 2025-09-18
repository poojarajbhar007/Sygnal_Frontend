import { Component, EventEmitter, Inject } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { Configuration } from '../../../../../shared/utilities/configuration';

@Component({
    selector: 'app-resource-amendment-request-destination-dialog.component',
    templateUrl: './resourse-amendment-requet-destination-dialog.component.html'
})

export class ResourceAmendmentDestinationDialogComponent extends FormHandlerService {

    formGroup = new UntypedFormGroup({
        id: new UntypedFormControl(0),
        eventScheduleResourceAllocationAmendmentId: new UntypedFormControl(0),
        eventScheduleClientsId: new UntypedFormControl(),
        km: new UntypedFormControl(),
        odoStart: new UntypedFormControl(),
        odoEnd: new UntypedFormControl(),
        purpose: new UntypedFormControl(),
        destination: new UntypedFormControl(),
        clientName: new UntypedFormControl(),
        isActive: new UntypedFormControl(true)
    });

    onAdd = new EventEmitter();

    private languageFile: any;

    constructor(public dialog: MatDialogRef<ResourceAmendmentDestinationDialogComponent>, private configs: Configuration
        , @Inject(MAT_DIALOG_DATA) public data: any, private notificationService: NotificationHandlerService) {
        super();
        this.languageFile = configs.languageFileObject;
        this.initilizedFormGroup();
    }

    initilizedFormGroup() {
        this.formGroup.get('eventScheduleClientsId').setValidators([Validators.required]);
        if (this.data.isKmTravelExtended) {
            this.formGroup.get('odoStart').setValidators([Validators.required]);
            this.formGroup.get('odoEnd').setValidators([Validators.required]);

            this.formGroup.get('odoStart').valueChanges.subscribe(() => { this.calculateKm(); });
            this.formGroup.get('odoEnd').valueChanges.subscribe(() => { this.calculateKm(); });
        }
        else {
            this.formGroup.get('km').setValidators([Validators.required]);
        }

        this.formGroup.get('eventScheduleClientsId').valueChanges.subscribe((val) => {
            const item = this.data.clients.filter(a => a.value === val);
            if (item !== undefined && item !== null && item.length > 0) {
                this.formGroup.get('clientName').patchValue(item[0].name);
            }
        });

        this.setValues();
    }

    setValues() {
        if (this.data.data !== undefined && this.data.data !== null) {
            if (this.data.data.eventScheduleClientsId !== null && this.data.data.eventScheduleClientsId !== 0 && this.data.data.clientName === null) {
                const item = this.data.clients.filter(a => a.value === this.data.data.eventScheduleClientsId);
                if (item !== undefined && item !== null && item.length > 0) {
                    this.data.data.clientName = item[0].name
                }
            }

            this.formGroup.patchValue(this.data.data);

        }
        else {
            this.formGroup.get('eventScheduleResourceAllocationAmendmentId').patchValue(this.data.amendmentRequestId)
        }
    }

    calculateKm() {
        const start = this.formGroup.get('odoStart').value;
        const end = this.formGroup.get('odoEnd').value;
        if (start != null && end != null && parseFloat(end) > parseFloat(start)) {
            const km = parseFloat(end) - parseFloat(start);
            this.formGroup.get('km').setValue(km);
        }
    }

    add() {
        if (this.validate()) {
            this.onAdd.emit(this.formGroup.getRawValue());
            this.dialog.close({ event: 'Cancel' });
        }

    }

    validate(): boolean {
        let isValid = this.formGroup.valid;

        if (this.formGroup.valid) {
            const start = this.formGroup.get('odoStart').value;
            const end = this.formGroup.get('odoEnd').value;
            if (start > end) {
                isValid = false;
                this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ResourceAmendmentRequest.Destinations.DestinationDialog.MillageErrorMessage);
            }
        }
        else { this.formValidation(this.formGroup); }
        return isValid;
    }

}