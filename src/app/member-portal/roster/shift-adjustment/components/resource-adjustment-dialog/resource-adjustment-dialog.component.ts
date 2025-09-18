import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import * as _ from 'underscore';

@Component({
    selector: 'resource-adjustment-dialog',
    templateUrl: './resource-adjustment-dialog.component.html'
})

export class ResourceAdjustmentDialogComponent implements OnInit {

    public onAdd = new EventEmitter();
    public adjustmentEventScheduleResourceId: number;
    public amendmentRequestId: number;
    public shiftAdjustmentId: number;
    public clientTypeId: number;
    public isAdjustment: boolean;
    public isContainerized: boolean;
    public isViewMode: boolean;

    constructor(public dialogRef: MatDialogRef<ResourceAdjustmentDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any
    ) {
    }

    ngOnInit(): void {
        this.adjustmentEventScheduleResourceId = this.data['eventScheduleResourceId'];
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