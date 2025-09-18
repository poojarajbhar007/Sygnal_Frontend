import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

@Component({
  selector: 'app-create-subsidiary',
  templateUrl: './create-subsidiary.component.html',
  styleUrls: ['./create-subsidiary.component.scss']
})
export class CreateSubsidiaryComponent implements OnInit {

  constructor(private _dialogRef: MatDialogRef<CreateSubsidiaryComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any) { }

  ngOnInit(): void {
  }

}
