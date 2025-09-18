import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RosterAddAddressComponent } from './roster-add-address.component';

describe('RosterAddAddressComponent', () => {
  let component: RosterAddAddressComponent;
  let fixture: ComponentFixture<RosterAddAddressComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ RosterAddAddressComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(RosterAddAddressComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
