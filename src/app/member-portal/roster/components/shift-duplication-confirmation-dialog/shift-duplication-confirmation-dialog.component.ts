import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import * as _ from 'underscore';

@Component({
    selector: 'shift-duplication-confirmation',
    templateUrl: './shift-duplication-confirmation-dialog.component.html'
})

export class ShiftDuplicationConfirmationDialogComponent implements OnInit {

    public nonCompliantMsgList: any;
    public statement2: string;

    constructor(public dialogRef: MatDialogRef<ShiftDuplicationConfirmationDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any
    ) {
    }

    ngOnInit(): void {
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

}