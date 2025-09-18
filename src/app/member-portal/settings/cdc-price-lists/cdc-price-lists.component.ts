import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-cdc-price-lists',
  templateUrl: './cdc-price-lists.component.html',
  styleUrls: ['./cdc-price-lists.component.scss']
})
export class CdcPriceListsComponent implements OnInit {

  selectedTab: number;
  
  constructor() { }

  ngOnInit(): void {
  }

  navigateToPreviousStage(){

  }
}
