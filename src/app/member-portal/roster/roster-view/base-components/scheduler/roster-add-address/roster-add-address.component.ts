import { Component, OnInit, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  selector: 'app-roster-add-address',
  templateUrl: './roster-add-address.component.html',
  styleUrls: ['./roster-add-address.component.scss']
})
export class RosterAddAddressComponent implements OnInit {

  public selectedClients = [
    {
      name: 'Meagan J Hearns',
      address: [{ addressType: 'Home', addressString: '96 qunitin Monsilidate, Queensland, Australia' }, { addressType: 'Office', addressString: '14 Eshelby Drive Vincent, Queensland, Australia' }]
    },
    {
      name: 'Maggie Burwell',
      address: [{ addressType: 'Home', addressString: '96 qunitin Monsilidate, Queensland, Australia' }, { addressType: 'Office', addressString: '14 Eshelby Drive Vincent, Queensland, Australia' }]
    },
    {
      name: 'Donald Wega',
      address: [{ addressType: 'Home', addressString: '96 qunitin Monsilidate, Queensland, Australia' }, { addressType: 'Office', addressString: '14 Eshelby Drive Vincent, Queensland, Australia' }]
    }
  ];

  constructor(@Inject(MAT_DIALOG_DATA) public data: any,) { }

  ngOnInit(): void {
  }

}
