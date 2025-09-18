import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientShiftsComponent } from './client-shifts.component';

describe('ClientShiftsComponent', () => {
  let component: ClientShiftsComponent;
  let fixture: ComponentFixture<ClientShiftsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientShiftsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ClientShiftsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
