import { Component, EventEmitter, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog';

@Component({
    selector: 'shift-recurrence-edit-confirmation-dialog',
    templateUrl: './shift-recurrence-edit-confirmation-dailog.component.html',
    styleUrls: ['./shift-recurrence-edit-confirmation-dialog.component.scss']
})

export class ShiftRecurrenceEditConfirmationDialogComponent {

    public toggleValue = '1';
    onRecurrenceDelete = new EventEmitter();

    constructor(public dialogRef: MatDialogRef<ShiftRecurrenceEditConfirmationDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any) { }

    save() { this.dialogRef.close({ event: 'Cancel', data: this.toggleValue }); }
}