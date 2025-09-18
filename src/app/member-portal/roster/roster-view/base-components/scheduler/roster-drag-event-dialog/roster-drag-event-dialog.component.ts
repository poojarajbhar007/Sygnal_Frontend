import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import * as _ from 'underscore';

@Component({
    selector: 'roster-drag-event-dialog',
    templateUrl: './roster-drag-event-dialog.component.html'
})

export class RosterDragEventDialogComponent implements OnInit {

    constructor(public dialogRef: MatDialogRef<RosterDragEventDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any
    ) {
    }

    ngOnInit(): void {
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

}