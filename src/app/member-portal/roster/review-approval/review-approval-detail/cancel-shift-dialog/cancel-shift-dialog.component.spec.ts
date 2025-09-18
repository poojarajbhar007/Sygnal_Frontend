import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CancelShiftDialogComponent } from './cancel-shift-dialog.component';

describe('CancelShiftDialogComponent', () => {
  let component: CancelShiftDialogComponent;
  let fixture: ComponentFixture<CancelShiftDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CancelShiftDialogComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CancelShiftDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
