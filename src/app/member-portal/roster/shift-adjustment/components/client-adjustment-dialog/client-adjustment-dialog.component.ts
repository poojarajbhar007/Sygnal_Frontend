import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog';
import * as _ from 'underscore';

@Component({
    selector: 'client-adjustment-dialog',
    templateUrl: './client-adjustment-dialog.component.html'
})

export class ClientAdjustmentDialogComponent implements OnInit {

    public onAdd = new EventEmitter();
    public eventScheduleClientId: number;
    public amendmentRequestId: number;
    public clientTypeId: number;
    public shiftAdjustmentId: number;
    public isAdjustment: number;
    public isContainerized: boolean;
    public isViewMode: boolean;

    constructor(public dialogRef: MatDialogRef<ClientAdjustmentDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any
    ) {
    }

    ngOnInit(): void {
        this.eventScheduleClientId = this.data['eventScheduleClientId'];
        this.amendmentRequestId = this.data['amendmentRequestId'];
        this.clientTypeId = this.data['clientTypeId'];
        this.shiftAdjustmentId = this.data['shiftAdjustmentId'];
        this.isAdjustment = this.data['isAdjustment'];
        this.isContainerized = this.data['isContainerized'];
        this.isViewMode = this.data['isViewMode'];
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

    public addAmendment(data: any) {
        this.onAdd.emit(data);
    }
}