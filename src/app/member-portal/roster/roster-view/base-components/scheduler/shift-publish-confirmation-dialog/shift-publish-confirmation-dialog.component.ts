import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import * as _ from 'underscore';

@Component({
    selector: 'shift-publish-confirmation',
    templateUrl: './shift-publish-confirmation-dialog.component.html'
})

export class ShiftPublishConfirmationDialogComponent implements OnInit {

    public statement1: string;
    public statement2: string;

    constructor(public dialogRef: MatDialogRef<ShiftPublishConfirmationDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any
    ) {
    }

    ngOnInit(): void {
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

}